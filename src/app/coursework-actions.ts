'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { profile } from '@/lib/auth';
import { db } from '@/lib/supabase/server';
import { buildOrderedQueue, canManageLab } from '@/lib/inventory-structures';

export async function submitDraft(form: FormData) {
  const user = await profile();
  if (!user) return { error: 'Masuk untuk mengajukan peminjaman.' };
  try {
    const items = z
      .array(z.object({ inventory_id: z.string().uuid(), quantity: z.number().int().positive() }))
      .min(1)
      .max(50)
      .parse(JSON.parse(String(form.get('items'))));
    const purpose = z.string().trim().min(5).max(5000).parse(form.get('purpose'));
    const start = z.iso.datetime().parse(form.get('start'));
    const end = z.iso.datetime().parse(form.get('end'));
    if (Date.parse(start) >= Date.parse(end)) return { error: 'Batas kembali harus setelah waktu mulai.' };

    const client = await db();
    const { data, error } = await client.rpc('request_borrowing_batch', {
      p_items: items,
      p_start: start,
      p_end: end,
      p_purpose: purpose,
      p_subject: String(form.get('subject') || ''),
      p_supervisor: String(form.get('supervisor') || ''),
    });
    if (error) {
      return {
        error: error.code === 'P0001' ? error.message : 'Pengajuan gagal. Periksa stok, jadwal, dan koneksi.',
      };
    }

    const createdIds = Array.isArray(data) ? (data as string[]) : [];
    const firstNewId = createdIds[0];
    let queuePosition = 1;
    let queueSize = createdIds.length;
    let code = '';

    if (firstNewId) {
      const { data: createdRow } = await client
        .from('borrowings')
        .select('id, laboratory_id, borrowing_code')
        .eq('id', firstNewId)
        .maybeSingle();

      if (createdRow?.laboratory_id) {
        code = createdRow.borrowing_code || '';
        const { data: pendingRows } = await client
          .from('borrowings')
          .select('id, borrowing_code, queue_order, created_at')
          .eq('laboratory_id', createdRow.laboratory_id)
          .eq('status', 'Pending')
          .limit(1000);

        const labQueue = buildOrderedQueue(pendingRows || []);
        queueSize = labQueue.size;
        const arr = labQueue.toArray();
        const foundIdx = arr.findIndex((r) => r.id === firstNewId);
        if (foundIdx >= 0) queuePosition = foundIdx + 1;
      }
    }

    revalidatePath('/app', 'layout');
    return {
      success: true,
      count: createdIds.length,
      code,
      position: queuePosition,
      size: queueSize,
      message: `Pengajuan masuk antrean, posisi #${queuePosition}${code ? ` (${code})` : ''}`,
    };
  } catch {
    return { error: 'Periksa daftar alat, jumlah, tujuan, dan tanggal.' };
  }
}

export async function processQueue(form: FormData) {
  const user = await profile();
  if (!user || !['admin', 'petugas', 'guru'].includes(user.role)) {
    return { error: 'Memerlukan akun Admin, Petugas Lab IPA, atau Guru TIK pengampu Labkom.' };
  }
  try {
    const laboratory = z.string().uuid().parse(form.get('laboratory'));
    const expected = z.string().uuid().parse(form.get('expected'));
    const decision = z.enum(['Approved', 'Rejected']).parse(form.get('decision'));
    const note = z.string().trim().max(5000).parse(form.get('note') || '');
    if (decision === 'Rejected' && note.length < 3) return { error: 'Isi alasan penolakan minimal 3 karakter.' };

    const client = await db();
    const { data: canManage } = await client.rpc('manages', { lab: laboratory });
    if (!canManage) {
      return {
        error:
          user.role === 'guru'
            ? 'Hanya Guru TIK yang berwenang memverifikasi Lab Komputer.'
            : 'Anda tidak memiliki wewenang mengelola laboratorium ini.',
      };
    }

    // Ambil data pending per lab TANPA .order() SQL, lalu bangun antrean FIFO di kode
    const { data, error } = await client
      .from('borrowings')
      .select('id, borrowing_code, queue_order, created_at')
      .eq('laboratory_id', laboratory)
      .eq('status', 'Pending')
      .limit(1000);

    if (error) return { error: 'Antrean tidak dapat dibaca.' };

    const queue = buildOrderedQueue(data || []);
    const first = queue.dequeue();
    if (!first || first.id !== expected) {
      return { error: 'Antrean telah berubah. Muat ulang halaman sebelum memproses.' };
    }

    const result = await client.rpc('transition_borrowing', {
      p_id: first.id,
      p_status: decision,
      p_note: note,
      p_condition: null,
      p_evidence: null,
    });
    if (result.error) {
      return {
        error:
          result.error.code === 'P0001'
            ? result.error.message
            : 'Keputusan belum tersimpan. Coba lagi.',
      };
    }

    const code = first.borrowing_code || first.id.slice(0, 8);
    const remaining = queue.size;
    revalidatePath('/app', 'layout');
    return {
      success: true,
      code,
      remaining,
      message: `DEQUEUE ${code}, sisa antrean ${remaining}`,
    };
  } catch {
    return { error: 'Permintaan antrean tidak valid.' };
  }
}

export async function processLabQueue(form: FormData) {
  const user = await profile();
  if (!user || !['admin', 'petugas', 'guru'].includes(user.role)) {
    return { error: 'Memerlukan akun Admin, Petugas Lab, atau Guru TIK pengampu Labkom.' };
  }

  try {
    const laboratory = z.string().uuid().parse(form.get('laboratory'));
    const expected = z.string().uuid().parse(form.get('expected'));
    const decision = z.enum(['scheduled', 'Rejected']).parse(form.get('decision'));

    const client = await db();
    const { data: labInfo } = await client
      .from('laboratories')
      .select('id, name, laboratory_code, responsible_user_id')
      .eq('id', laboratory)
      .maybeSingle();

    if (!canManageLab(user, labInfo)) {
      return { error: 'Anda tidak memiliki wewenang untuk memverifikasi jadwal laboratorium ini.' };
    }

    // Ambil antrean Pending ruang lab TANPA .order() SQL, lalu bangun Queue FIFO di kode
    const { data: pendingSchedules, error } = await client
      .from('schedules')
      .select('id, user_id, activity_name, class_name, created_at')
      .eq('laboratory_id', laboratory)
      .eq('status', 'Pending')
      .limit(1000);

    if (error) return { error: 'Antrean ruang lab tidak dapat dibaca.' };

    const labQueue = buildOrderedQueue(pendingSchedules || []);
    const first = labQueue.dequeue();
    if (!first || first.id !== expected) {
      return { error: 'Hanya pengajuan ruang lab paling depan pada antrean (FIFO) yang dapat diproses.' };
    }

    if (first.user_id === user.id && user.role !== 'admin') {
      return { error: 'Anda tidak dapat menyetujui pengajuan ruang lab milik Anda sendiri.' };
    }

    const { error: updateErr } = await client
      .from('schedules')
      .update({ status: decision })
      .eq('id', first.id);

    if (updateErr) {
      return { error: updateErr.message || 'Gagal memperbarui status pengajuan ruang lab.' };
    }

    const code = `${first.activity_name} (${first.class_name || '—'})`;
    const remaining = labQueue.size;
    revalidatePath('/app', 'layout');
    return {
      success: true,
      code,
      remaining,
      message: `DEQUEUE ${code}, sisa antrean ${remaining}`,
    };
  } catch {
    return { error: 'Permintaan verifikasi ruang lab tidak valid.' };
  }
}