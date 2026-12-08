'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { db, configured } from '@/lib/supabase/server';
import { profile } from '@/lib/auth';

const text = z.string().trim().min(1).max(5000);
const uuid = z.string().uuid();
const optional = z.string().max(5000).optional().default('');
const date = z.string().min(1).refine((v) => !Number.isNaN(Date.parse(v)), 'Tanggal tidak valid');

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function normalizeRole(role?: string | null): 'admin' | 'petugas' | 'guru' | 'siswa' {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'admin') return 'admin';
  if (r === 'petugas' || r === 'laboran') return 'petugas';
  if (r === 'guru') return 'guru';
  return 'siswa';
}

const ROLE_LABELS: Record<'admin' | 'petugas' | 'guru' | 'siswa', string> = {
  admin: 'Admin',
  petugas: 'Petugas Lab',
  guru: 'Guru',
  siswa: 'Murid',
};

function isGuruTik(user: { role?: string; email?: string; class_name?: string; name?: string }): boolean {
  if (normalizeRole(user.role) !== 'guru') return false;
  const email = String(user.email || '').toLowerCase();
  const info = `${user.class_name || ''} ${user.name || ''}`.toLowerCase();
  return /\.(gurutik|guruinformatika|gurukomputer)@/.test(email) || /\b(tik|informatika|komputer)\b/.test(info);
}

function isComputerLab(lab: { name?: string; type?: string; laboratory_code?: string } | null | undefined): boolean {
  if (!lab) return false;
  const info = `${lab.name || ''} ${lab.type || ''} ${lab.laboratory_code || ''}`.toLowerCase();
  return /\b(komputer|tik|informatika|labkom)\b/.test(info);
}

function isScienceLab(lab: { name?: string; type?: string; laboratory_code?: string } | null | undefined): boolean {
  if (!lab) return false;
  const info = `${lab.name || ''} ${lab.type || ''} ${lab.laboratory_code || ''}`.toLowerCase();
  return /\b(ipa|biologi|kimia|fisika)\b/.test(info);
}

function canManageLab(
  user: { role?: string; email?: string; class_name?: string; name?: string },
  lab: { name?: string; type?: string; laboratory_code?: string } | null | undefined
): boolean {
  const role = normalizeRole(user.role);
  if (role === 'admin') return true;
  if (role === 'petugas') return isScienceLab(lab);
  if (isGuruTik(user)) return isComputerLab(lab);
  return false;
}

// Hapus arsip riwayat HANYA untuk Admin
function canDeleteHistoryRecords(user: { role?: string }): boolean {
  return normalizeRole(user.role) === 'admin';
}

function inferRoleFromEmail(email: string): { role: 'admin' | 'petugas' | 'guru' | 'siswa'; className?: string } | null {
  const em = email.trim().toLowerCase();
  if (/(^|[.+_-])admin([@.+_-]|$)/.test(em)) return { role: 'admin' };
  if (/(^|[.+_-])(petugas|laboran)([@.+_-]|$)/.test(em)) return { role: 'petugas', className: 'Petugas Lab IPA' };
  if (/(^|[.+_-])guru[a-z0-9_-]*([@.+_-]|$)/.test(em)) {
    if (/(gurutik|guruinformatika|gurukomputer)/.test(em)) return { role: 'guru', className: 'Guru TIK' };
    if (em.includes('gurufisika')) return { role: 'guru', className: 'Guru Fisika' };
    if (em.includes('gurukimia')) return { role: 'guru', className: 'Guru Kimia' };
    if (em.includes('gurubiologi')) return { role: 'guru', className: 'Guru Biologi' };
    return { role: 'guru' };
  }
  if (/(^|[.+_-])(murid|siswa)([@.+_-]|$)/.test(em)) return { role: 'siswa' };
  return null;
}

function parseEvidencePaths(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    }
  } catch {
    // single path
  }
  return [trimmed];
}

function borrowingStatusLabel(status: string): string {
  const map: Record<string, string> = {
    Pending: 'Menunggu persetujuan',
    Approved: 'Disetujui',
    Rejected: 'Ditolak',
    'Ready for Pickup': 'Siap diambil',
    Borrowed: 'Sedang dipinjam',
    'Return Requested': 'Pengembalian diajukan',
    Returned: 'Diterima petugas',
    Completed: 'Selesai',
    Cancelled: 'Dibatalkan',
    Dibatalkan: 'Dibatalkan',
  };
  return map[status] || status;
}

const inventory = z.object({
  inventory_code: text,
  name: text,
  category_id: uuid,
  laboratory_id: uuid,
  brand: optional,
  model: optional,
  description: optional,
  image: optional,
  total_stock: z.coerce.number().int().min(0),
  condition_status: z.enum(['Baik', 'Sangat Baik', 'Perlu Pemeriksaan', 'Rusak Ringan', 'Rusak Berat', 'Dalam Perbaikan']),
  storage_location: text,
  procurement_date: optional,
  status: z.enum(['active', 'inactive', 'repair']),
});

const schemas = {
  laboratories: z.object({
    laboratory_code: text,
    name: text,
    type: text,
    building: optional,
    floor: optional,
    room_number: optional,
    capacity: z.coerce.number().int().min(0),
    description: optional,
    responsible_user_id: z.union([uuid, z.literal('')]).transform((v) => v || null),
    status: z.enum(['active', 'inactive']),
  }),
  categories: z.object({ name: text, description: optional }),
  schedules: z.object({
    laboratory_id: uuid,
    user_id: uuid,
    activity_name: text,
    subject_name: optional,
    teacher_name: optional,
    class_name: optional,
    start_datetime: date,
    end_datetime: date,
    description: optional,
    status: z.enum(['Pending', 'scheduled', 'completed', 'cancelled', 'Rejected']),
  }),
  damage_reports: z.object({
    inventory_id: uuid,
    report_type: text,
    affected_quantity: z.coerce.number().int().min(1).default(1),
    description: text,
    image: optional,
  }),
  maintenance_records: z.object({
    inventory_id: uuid,
    maintenance_type: text,
    action_description: text,
    cost: z.union([z.literal(''), z.coerce.number().min(0)]),
    condition_after: z.enum(['Baik', 'Sangat Baik', 'Perlu Pemeriksaan', 'Rusak Ringan', 'Rusak Berat', 'Dalam Perbaikan']),
    maintenance_date: date,
    next_maintenance_date: optional,
    notes: optional,
    recovered_quantity: z.coerce.number().int().min(0),
  }),
};

function safeMessage(error: { code?: string; message?: string }) {
  if (error.code === '23505') {
    return error.message ? `Kode atau data sudah digunakan (${error.message}).` : 'Kode atau data sudah digunakan.';
  }
  if (error.code === '23P01') return 'Jadwal bertabrakan dengan pemakaian ruang lab lain di jam tersebut.';
  if (error.code === '42501') return 'Anda tidak memiliki izin untuk tindakan ini.';
  if (error.code === 'P0001') return error.message || 'Tindakan tidak valid.';
  return 'Data tidak dapat disimpan. Periksa isian dan koneksi, lalu coba lagi.';
}

export async function mutate(kind: string, form: FormData) {
  if (!configured()) return { error: 'Supabase belum terhubung. Selesaikan konfigurasi terlebih dahulu.' };
  const user = await profile();
  if (!user) return { error: 'Silakan masuk kembali.' };
  const client = await db();
  const writer = adminClient() || client;
  const raw = Object.fromEntries(form.entries());
  const id = typeof raw.id === 'string' && raw.id ? uuid.safeParse(raw.id) : null;
  if (id && !id.success) return { error: 'ID tidak valid.' };
  const recordId = id?.success ? id.data : null;
  try {
    let result: { error: { code?: string; message?: string } | null; data?: unknown } = { error: null };
    if (kind === 'inventory') {
      const data = inventory.parse(raw);
      result = await client.rpc('save_inventory', { p_id: recordId, p_data: data });
    } else if (kind === 'borrow') {
      const data = z
        .object({
          inventory_id: uuid,
          quantity: z.coerce.number().int().positive(),
          borrowing_date: date,
          expected_return_date: date,
          purpose: text,
          subject_name: optional,
          supervisor_name: optional,
        })
        .parse(raw);
      result = await client.rpc('request_borrowing', {
        p_inventory: data.inventory_id,
        p_quantity: data.quantity,
        p_start: data.borrowing_date,
        p_end: data.expected_return_date,
        p_purpose: data.purpose,
        p_subject: data.subject_name,
        p_supervisor: data.supervisor_name,
      });
      if (!result.error) {
        const refId = typeof result.data === 'string' ? result.data : null;
        await writer.from('notifications').insert({
          user_id: user.id,
          type: 'borrowing',
          reference_id: refId,
          title: 'Pengajuan peminjaman alat terkirim',
          message: `Pengajuan (${data.quantity} unit) untuk "${data.purpose}" sedang menunggu persetujuan petugas lab terkait.`,
          is_read: false,
        });
      }
    } else if (kind === 'book_lab') {
      const data = z
        .object({
          laboratory_id: uuid,
          activity_name: text,
          subject_name: optional,
          teacher_name: text,
          class_name: text,
          start_datetime: date,
          end_datetime: date,
          description: optional,
        })
        .parse(raw);
      if (Date.parse(data.end_datetime) <= Date.parse(data.start_datetime)) {
        return { error: 'Waktu selesai harus lebih akhir dari waktu mulai.' };
      }
      const { data: targetLab } = await client
        .from('laboratories')
        .select('id, name, status, map_visible')
        .eq('id', data.laboratory_id)
        .single();
      if (!targetLab || targetLab.status !== 'active' || targetLab.map_visible === false) {
        return { error: 'Ruang laboratorium ini sedang tidak aktif atau dalam perbaikan sehingga tidak dapat dipesan.' };
      }
      const { data: conflicts } = await client
        .from('schedules')
        .select('id, class_name, activity_name')
        .eq('laboratory_id', data.laboratory_id)
        .in('status', ['Pending', 'scheduled'])
        .lt('start_datetime', data.end_datetime)
        .gt('end_datetime', data.start_datetime)
        .limit(1);
      if (conflicts && conflicts.length > 0) {
        const c = conflicts[0];
        return {
          error: `Jadwal bentrok! Ruang ${targetLab.name} sudah diajukan atau dibooking pada jam tersebut oleh kelas ${c.class_name || 'lain'} (${c.activity_name}).`,
        };
      }
      const initialStatus = normalizeRole(user.role) === 'admin' ? 'scheduled' : 'Pending';
      const { data: inserted, error: schedErr } = await client
        .from('schedules')
        .insert({
          laboratory_id: data.laboratory_id,
          user_id: user.id,
          activity_name: data.activity_name,
          subject_name: data.subject_name,
          teacher_name: data.teacher_name,
          class_name: data.class_name,
          start_datetime: data.start_datetime,
          end_datetime: data.end_datetime,
          description: data.description,
          status: initialStatus,
        })
        .select('id, laboratories(name)')
        .single();
      if (schedErr) return { error: safeMessage(schedErr) };
      const labName = (inserted as { laboratories?: { name?: string } })?.laboratories?.name || targetLab.name;
      await writer.from('notifications').insert({
        user_id: user.id,
        type: 'schedule',
        reference_id: inserted?.id || null,
        title:
          initialStatus === 'scheduled'
            ? `Peminjaman ${labName} aktif`
            : `Pengajuan ruang ${labName} terkirim`,
        message:
          initialStatus === 'scheduled'
            ? `Ruang ${labName} untuk kelas ${data.class_name} (${data.activity_name}, Guru Mapel: ${data.teacher_name}) telah dijadwalkan dan ditandai di denah.`
            : `Pengajuan ruang ${labName} untuk kelas ${data.class_name} (${data.activity_name}, Guru Mapel: ${data.teacher_name}) menunggu persetujuan penanggung jawab lab.`,
        is_read: false,
      });
      result = { error: null, data: inserted };
    } else if (kind === 'lab_schedule_status') {
      if (!recordId) return { error: 'ID jadwal tidak valid.' };
      const data = z
        .object({ status: z.enum(['scheduled', 'completed', 'cancelled', 'Rejected']) })
        .parse(raw);
      const { data: targetSched, error: fetchErr } = await writer
        .from('schedules')
        .select('id, user_id, activity_name, class_name, status, laboratories(name, type, laboratory_code)')
        .eq('id', recordId)
        .single();
      if (fetchErr || !targetSched) return { error: 'Data jadwal ruang lab tidak ditemukan.' };
      const labInfo = (targetSched as { laboratories?: { name?: string; type?: string; laboratory_code?: string } })?.laboratories;
      const isOwner = targetSched.user_id === user.id;
      const isManager = canManageLab(user, labInfo);
      if (data.status === 'cancelled' && isOwner && targetSched.status === 'Pending') {
        result = await writer.from('schedules').update({ status: 'cancelled' }).eq('id', recordId);
      } else if (data.status === 'completed' && (isOwner || isManager) && targetSched.status === 'scheduled') {
        result = await writer.from('schedules').update({ status: 'completed' }).eq('id', recordId);
      } else {
        if (!isManager) {
          return { error: 'Anda tidak memiliki wewenang untuk menyetujui atau menolak jadwal laboratorium ini.' };
        }
        if (isOwner && normalizeRole(user.role) !== 'admin') {
          return { error: 'Anda tidak dapat menyetujui pengajuan ruang lab milik Anda sendiri.' };
        }
        result = await writer.from('schedules').update({ status: data.status }).eq('id', recordId);
      }
      if (!result.error) {
        const labName = labInfo?.name || 'Laboratorium';
        const statusTitle =
          data.status === 'scheduled'
            ? `Pengajuan ruang ${labName} disetujui`
            : data.status === 'Rejected'
              ? `Pengajuan ruang ${labName} ditolak`
              : data.status === 'cancelled'
                ? `Jadwal ruang ${labName} dibatalkan`
                : `Pemakaian ruang ${labName} selesai`;
        const statusMsg =
          data.status === 'scheduled'
            ? `Pengajuan ruang ${labName} untuk kelas ${targetSched.class_name || '—'} (${targetSched.activity_name}) telah disetujui dan tampil di denah sekolah.`
            : data.status === 'Rejected'
              ? `Pengajuan ruang ${labName} untuk kelas ${targetSched.class_name || '—'} (${targetSched.activity_name}) ditolak.`
              : data.status === 'cancelled'
                ? `Jadwal ruang ${labName} untuk kelas ${targetSched.class_name || '—'} (${targetSched.activity_name}) telah dibatalkan.`
                : `Sesi pemakaian ruang ${labName} (${targetSched.activity_name}) telah ditandai selesai.`;
        await writer
          .from('notifications')
          .update({ title: statusTitle, message: statusMsg })
          .eq('type', 'schedule')
          .eq('reference_id', recordId);
        if (!isOwner && targetSched.user_id) {
          await writer.from('notifications').insert({
            user_id: targetSched.user_id,
            type: 'schedule',
            reference_id: recordId,
            title: statusTitle,
            message: statusMsg,
            is_read: false,
          });
        }
      }
    } else if (kind === 'delete_lab_schedule') {
      if (!canDeleteHistoryRecords(user)) {
        return { error: 'Hanya Admin yang memiliki hak menghapus arsip jadwal ruang lab.' };
      }
      if (!recordId) return { error: 'ID jadwal tidak valid.' };
      result = await client.rpc('delete_lab_schedule_record', { p_schedule_id: recordId });
    } else if (kind === 'delete_borrowing') {
      if (!canDeleteHistoryRecords(user)) {
        return { error: 'Hanya Admin yang memiliki hak menghapus arsip riwayat peminjaman.' };
      }
      if (!recordId) return { error: 'ID peminjaman tidak valid.' };
      result = await client.rpc('delete_borrowing_record', { p_borrowing_id: recordId });
    } else if (kind === 'transition') {
      const data = z
        .object({
          borrowing_id: uuid,
          status: text,
          note: optional,
          condition: optional,
          evidence_image: optional,
          return_location: optional,
          receiver_name: optional,
        })
        .parse(raw);
      const evidenceList = parseEvidencePaths(data.evidence_image);
      const storedEvidence =
        evidenceList.length > 1
          ? JSON.stringify(evidenceList)
          : evidenceList[0] || '';
      if (data.status === 'Borrowed' && evidenceList.length === 0 && normalizeRole(user.role) === 'siswa') {
        return { error: 'Bukti foto pengambilan alat wajib dilampirkan (minimal 1 foto).' };
      }
      if (data.status === 'Return Requested' || data.status === 'Returned') {
        const isDirectReturnByStaff = data.status === 'Returned' && evidenceList.length > 0;
        if (data.status === 'Return Requested' && evidenceList.length === 0) {
          return { error: 'Bukti foto kondisi alat wajib dilampirkan (minimal 1 foto) saat mengajukan pengembalian.' };
        }
        const selectedCondition = data.condition || 'Baik';
        if (selectedCondition !== 'Baik' && !data.note.trim()) {
          return { error: 'Harap isi catatan / kronologi kerusakan jika alat rusak atau hilang.' };
        }
        const combinedNote = [
          data.note.trim(),
          data.return_location.trim() ? `Lokasi: ${data.return_location.trim()}` : '',
          data.receiver_name.trim() ? `Penerima: ${data.receiver_name.trim()}` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        if (isDirectReturnByStaff) {
          const { data: currentBorrow } = await writer
            .from('borrowings')
            .select('status')
            .eq('id', data.borrowing_id)
            .single();
          if (currentBorrow?.status === 'Borrowed') {
            await client.rpc('transition_borrowing', {
              p_id: data.borrowing_id,
              p_status: 'Return Requested',
              p_note: combinedNote || 'Pengembalian langsung diterima petugas/guru di lab',
              p_condition: selectedCondition,
              p_evidence: storedEvidence,
            });
          }
        }
        result = await client.rpc('transition_borrowing', {
          p_id: data.borrowing_id,
          p_status: data.status,
          p_note: combinedNote || data.note,
          p_condition: selectedCondition,
          p_evidence: storedEvidence || null,
        });
        if (!result.error) {
          if (storedEvidence) {
            const { data: latestLog } = await writer
              .from('borrowing_logs')
              .select('id')
              .eq('borrowing_id', data.borrowing_id)
              .eq('status', data.status)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            if (latestLog?.id) {
              await writer
                .from('borrowing_logs')
                .update({ evidence_image: storedEvidence })
                .eq('id', latestLog.id);
            }
          }
          const { data: existingReturn } = await writer
            .from('returns')
            .select('id, evidence_image, notes')
            .eq('borrowing_id', data.borrowing_id)
            .maybeSingle();
          const oldPaths = parseEvidencePaths(String(existingReturn?.evidence_image || ''));
          const mergedPaths = Array.from(new Set([...oldPaths, ...evidenceList]));
          const finalEvidence =
            mergedPaths.length > 1
              ? JSON.stringify(mergedPaths)
              : mergedPaths[0] || null;
          if (existingReturn) {
            const mergedNote =
              existingReturn.notes && combinedNote && existingReturn.notes !== combinedNote
                ? `${existingReturn.notes} | Verifikasi (${user.name}): ${combinedNote}`
                : combinedNote || existingReturn.notes;
            await writer
              .from('returns')
              .update({
                received_by: user.id,
                condition_status: selectedCondition,
                ...(finalEvidence ? { evidence_image: finalEvidence } : {}),
                notes: mergedNote,
              })
              .eq('id', existingReturn.id);
          } else {
            await writer.from('returns').insert({
              borrowing_id: data.borrowing_id,
              received_by: user.id,
              condition_status: selectedCondition,
              evidence_image: finalEvidence,
              notes: combinedNote || 'Pengembalian dengan bukti foto',
            });
          }
          const { data: borrowingInfo } = await writer
            .from('borrowings')
            .select('user_id, borrowing_code, borrowing_details(inventory_id, quantity)')
            .eq('id', data.borrowing_id)
            .single();
          const borrowCode = (borrowingInfo as { borrowing_code?: string })?.borrowing_code || data.borrowing_id;
          const borrowerId = (borrowingInfo as { user_id?: string })?.user_id;
          if (borrowerId && borrowerId !== user.id) {
            await writer.from('notifications').insert({
              user_id: borrowerId,
              type: 'borrowing',
              reference_id: data.borrowing_id,
              title: `Status peminjaman ${borrowCode}: ${borrowingStatusLabel(data.status)}`,
              message: combinedNote || `Pembaruan status peminjaman ${borrowCode} menjadi ${borrowingStatusLabel(data.status)}.`,
              is_read: false,
            });
          }
          if (selectedCondition !== 'Baik' && selectedCondition !== 'Perlu Pemeriksaan') {
            const details =
              (borrowingInfo as { borrowing_details?: Array<{ inventory_id: string; quantity: number }> })
                ?.borrowing_details || [];
            for (const det of details) {
              await writer.from('damage_reports').insert({
                inventory_id: det.inventory_id,
                reporter_id: user.id,
                report_type: selectedCondition,
                affected_quantity: det.quantity || 1,
                description: `[Otomatis dari Pengembalian ${borrowCode}] ${combinedNote}`,
                image: mergedPaths[0] || '',
              });
            }
            await writer.from('notifications').insert({
              user_id: borrowerId || user.id,
              type: 'damage',
              reference_id: data.borrowing_id,
              title: 'Laporan kerusakan otomatis tercatat',
              message: `Status "${selectedCondition}" pada pengembalian ${borrowCode} telah diteruskan otomatis ke Laporan Kerusakan.`,
              is_read: false,
            });
          }
        }
      } else {
        result = await client.rpc('transition_borrowing', {
          p_id: data.borrowing_id,
          p_status: data.status,
          p_note: data.note,
          p_condition: data.condition || null,
          p_evidence: storedEvidence || null,
        });
        if (!result.error) {
          if (storedEvidence) {
            if (data.status === 'Borrowed') {
              await writer
                .from('borrowings')
                .update({ pickup_evidence: storedEvidence })
                .eq('id', data.borrowing_id);
            }
            const { data: latestLog } = await writer
              .from('borrowing_logs')
              .select('id')
              .eq('borrowing_id', data.borrowing_id)
              .eq('status', data.status)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            if (latestLog?.id) {
              await writer
                .from('borrowing_logs')
                .update({ evidence_image: storedEvidence })
                .eq('id', latestLog.id);
            }
          }
          const { data: bMeta } = await writer
            .from('borrowings')
            .select('user_id, borrowing_code')
            .eq('id', data.borrowing_id)
            .single();
          const bCode = bMeta?.borrowing_code || data.borrowing_id;
          if (bMeta?.user_id && bMeta.user_id !== user.id) {
            await writer.from('notifications').insert({
              user_id: bMeta.user_id,
              type: 'borrowing',
              reference_id: data.borrowing_id,
              title: `Status peminjaman ${bCode}: ${borrowingStatusLabel(data.status)}`,
              message: data.note.trim() || `Status peminjaman ${bCode} diperbarui menjadi ${borrowingStatusLabel(data.status)}.`,
              is_read: false,
            });
          }
        }
      }
    } else if (kind === 'marker') {
      if (normalizeRole(user.role) !== 'admin') return { error: 'Hanya Admin dapat mengatur marker.' };
      const data = z
        .object({
          map_x: z.coerce.number().min(0).max(100),
          map_y: z.coerce.number().min(0).max(100),
          map_label: text,
          map_visible: z.enum(['true', 'false']).transform((v) => v === 'true'),
          status_note: optional,
        })
        .parse(raw);
      const updatePayload: Record<string, unknown> = {
        map_x: data.map_x,
        map_y: data.map_y,
        map_label: data.map_label,
        map_visible: data.map_visible,
        status: data.map_visible ? 'active' : 'inactive',
        map_updated_at: new Date().toISOString(),
      };
      if (data.status_note.trim()) {
        updatePayload.description = data.status_note.trim();
      }
      result = await client
        .from('laboratories')
        .update(updatePayload)
        .eq('id', recordId);
    } else if (kind === 'map') {
      if (normalizeRole(user.role) !== 'admin') return { error: 'Hanya Admin.' };
      result = await client.rpc('activate_map', {
        p_path: text.parse(raw.file_path),
        p_name: text.parse(raw.name),
      });
    } else if (kind === 'profile') {
      result = await client.rpc('update_my_profile', {
        p_name: text.parse(raw.name),
        p_class: String(raw.class_name || ''),
        p_phone: String(raw.phone || ''),
        p_image: raw.profile_image || null,
      });
    } else if (kind === 'users') {
      if (normalizeRole(user.role) !== 'admin' || recordId === user.id)
        return { error: 'Admin tidak dapat mengubah hak akses akunnya sendiri.' };
      const data = z
        .object({
          role: z.enum(['admin', 'petugas', 'guru', 'siswa']),
          class_name: optional,
          status: z.enum(['active', 'inactive']),
        })
        .parse(raw);
      result = await writer
        .from('profiles')
        .update({ role: data.role, class_name: data.class_name, status: data.status })
        .eq('id', recordId);
    } else if (kind === 'notification') {
      if (!recordId) return { error: 'ID notifikasi tidak valid.' };
      result = await client.rpc('read_notification', { p_id: recordId });
      if (result.error) {
        result = await writer
          .from('notifications')
          .update({ is_read: true })
          .eq('id', recordId);
      }
    } else if (kind === 'settings') {
      if (normalizeRole(user.role) !== 'admin') return { error: 'Hanya Admin.' };
      result = await client
        .from('settings')
        .update({
          school_name: text.parse(raw.school_name),
          school_description: String(raw.school_description || ''),
          updated_at: new Date().toISOString(),
        })
        .eq('id', true);
    } else if (kind === 'damage_status') {
      if (!recordId) return { error: 'ID laporan tidak valid.' };
      const data = z
        .object({
          status: z.enum(['Pending', 'Reviewing', 'In Repair', 'Resolved', 'Closed']),
          handling_notes: text,
        })
        .parse(raw);
      result = await client.rpc('handle_damage_report', {
        p_id: recordId,
        p_status: data.status,
        p_notes: data.handling_notes,
      });
      if (!result.error) {
        const { data: dmgRow } = await writer
          .from('damage_reports')
          .select('id, reporter_id, inventory(name)')
          .eq('id', recordId)
          .maybeSingle();
        const invTitle = (dmgRow as { inventory?: { name?: string } })?.inventory?.name || 'Alat';
        const notifTitle = `Pembaruan laporan kerusakan: ${data.status}`;
        const notifMsg = `${invTitle} — ${data.handling_notes}`;
        await writer
          .from('notifications')
          .update({ title: notifTitle, message: notifMsg })
          .eq('type', 'damage')
          .eq('reference_id', recordId);
        if (dmgRow?.reporter_id && dmgRow.reporter_id !== user.id) {
          await writer.from('notifications').insert({
            user_id: dmgRow.reporter_id,
            type: 'damage',
            reference_id: recordId,
            title: notifTitle,
            message: notifMsg,
            is_read: false,
          });
        }
      }
    } else if (kind in schemas) {
      const key = kind as keyof typeof schemas;
      const data = schemas[key].parse(raw);
      if (key === 'maintenance_records') {
        result = await client.rpc('record_maintenance', { p_data: data });
      } else if (key === 'schedules') {
        if (normalizeRole(user.role) !== 'admin') return { error: 'Hanya Admin yang dapat mengelola langsung data jadwal.' };
        const schedData = data as z.infer<typeof schemas.schedules>;
        if (Date.parse(schedData.end_datetime) <= Date.parse(schedData.start_datetime)) {
          return { error: 'Waktu selesai harus lebih akhir dari waktu mulai.' };
        }
        if (['Pending', 'scheduled'].includes(schedData.status)) {
          let conflictQuery = client
            .from('schedules')
            .select('id, class_name, activity_name')
            .eq('laboratory_id', schedData.laboratory_id)
            .in('status', ['Pending', 'scheduled'])
            .lt('start_datetime', schedData.end_datetime)
            .gt('end_datetime', schedData.start_datetime);
          if (recordId) conflictQuery = conflictQuery.neq('id', recordId);
          const { data: conflicts } = await conflictQuery.limit(1);
          if (conflicts && conflicts.length > 0) {
            return { error: `Jadwal bentrok dengan kegiatan "${conflicts[0].activity_name}" di jam tersebut.` };
          }
        }
        result = recordId
          ? await client.from('schedules').update(schedData).eq('id', recordId)
          : await client.from('schedules').insert(schedData);
      } else {
        const payload: Record<string, unknown> = key === 'damage_reports' ? { ...data, reporter_id: user.id } : data;
        result = recordId
          ? await client.from(key).update(payload).eq('id', recordId)
          : await client.from(key).insert(payload);
      }
    } else return { error: 'Tindakan tidak dikenali.' };
    if (result.error) return { error: safeMessage(result.error) };
    revalidatePath('/', 'layout');
    revalidatePath('/school-map');
    revalidatePath('/app/school-map');
    revalidatePath('/app/markers');
    revalidatePath('/app/borrowings');
    revalidatePath('/app/queue');
    revalidatePath('/app/returns');
    revalidatePath('/app/book-lab');
    revalidatePath('/app/schedules');
    revalidatePath('/app/damage');
    revalidatePath('/app/maintenance');
    revalidatePath('/app/users');
    revalidatePath('/app/notifications');
    revalidatePath('/app/dashboard');
    return {
      success: true,
      message:
        kind === 'marker'
          ? 'Perubahan posisi dan status ruangan pada denah berhasil disimpan.'
          : kind === 'delete_borrowing' || kind === 'delete_lab_schedule'
            ? 'Arsip riwayat berhasil dihapus oleh Admin.'
            : 'Data berhasil disimpan.',
      data: result.data,
    };
  } catch (error) {
    return {
      error:
        error instanceof z.ZodError
          ? 'Periksa semua isian wajib, angka, dan tanggal.'
          : 'Permintaan gagal. Silakan coba kembali.',
    };
  }
}

export async function authAction(kind: string, form: FormData) {
  if (!configured()) return { error: 'Supabase belum terhubung. Ikuti panduan konfigurasi.' };
  const client = await db();
  const email = String(form.get('email') || '').trim();
  const password = String(form.get('password') || '');
  const className = String(form.get('class_name') || '').trim();
  const requestedRoleRaw = String(
    form.get('role') || form.get('selected_role') || form.get('login_role') || form.get('as_role') || ''
  )
    .trim()
    .toLowerCase();

  if (kind !== 'reset' && !z.email().safeParse(email).success) return { error: 'Email tidak valid.' };
  if (kind !== 'forgot' && password.length < 6) return { error: 'Password minimal 6 karakter.' };
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  let result;
  if (kind === 'login') result = await client.auth.signInWithPassword({ email, password });
  else if (kind === 'register') {
    const inferred = inferRoleFromEmail(email);
    const targetRole = inferred?.role || 'siswa';
    const effectiveClass = className || inferred?.className || '';
    if ((targetRole === 'siswa' || targetRole === 'guru') && !effectiveClass) {
      return {
        error:
          targetRole === 'guru'
            ? 'Untuk akun Guru, kolom Kelas / Mata Pelajaran wajib diisi (contoh: Guru TIK atau Guru Fisika).'
            : 'Untuk akun Murid, kolom Kelas / Mata Pelajaran wajib diisi (contoh: XI IPA 1).',
      };
    }
    result = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: String(form.get('name') || 'Pengguna'),
          class_name: effectiveClass,
        },
        emailRedirectTo: origin + '/auth/callback',
      },
    });
    if (!result.error && result.data.user) {
      const writer = adminClient() || client;
      const updateFields: Record<string, string> = { role: targetRole, status: 'active' };
      if (effectiveClass) updateFields.class_name = effectiveClass;
      await writer.from('profiles').update(updateFields).eq('id', result.data.user.id);
    }
  } else if (kind === 'forgot')
    result = await client.auth.resetPasswordForEmail(email, { redirectTo: origin + '/auth/callback?next=/reset-password' });
  else if (kind === 'reset') result = await client.auth.updateUser({ password });
  else return { error: 'Permintaan tidak valid.' };
  if (result.error)
    return {
      error:
        kind === 'login'
          ? 'Email atau password tidak sesuai, atau akun belum diverifikasi.'
          : result.error.message || 'Permintaan belum berhasil. Periksa isian dan coba kembali.',
    };
  if (kind === 'login') {
    const {
      data: { user: loggedInUser },
    } = await client.auth.getUser();
    if (loggedInUser) {
      const writer = adminClient() || client;
      let { data: prof } = await writer
        .from('profiles')
        .select('role, status, class_name')
        .eq('id', loggedInUser.id)
        .single();
      const inferred = inferRoleFromEmail(email);
      if (prof && inferred && normalizeRole(prof.role) !== inferred.role) {
        const updatePayload: Record<string, string> = { role: inferred.role };
        if (inferred.className && !prof.class_name) updatePayload.class_name = inferred.className;
        await writer.from('profiles').update(updatePayload).eq('id', loggedInUser.id);
        prof = { ...prof, ...updatePayload };
      }
      if (prof && prof.status && prof.status !== 'active') {
        await client.auth.signOut();
        return { error: 'Akun Anda sedang dinonaktifkan oleh Admin. Hubungi administrator sekolah.' };
      }

      // Validasi pilihan role pada form login (Admin / Petugas / Guru / Murid)
      const actualRole = normalizeRole(prof?.role || inferred?.role);
      if (requestedRoleRaw && ['admin', 'petugas', 'laboran', 'guru', 'siswa', 'murid'].includes(requestedRoleRaw)) {
        const expectedRole = normalizeRole(requestedRoleRaw);
        if (actualRole !== expectedRole) {
          await client.auth.signOut();
          return {
            error: `Akses ditolak: Akun ini terdaftar sebagai ${ROLE_LABELS[actualRole]}, sehingga tidak dapat masuk melalui menu login ${ROLE_LABELS[expectedRole]}.`,
          };
        }
      }
    }
    revalidatePath('/', 'layout');
    redirect('/app/dashboard');
  }
  return {
    success: true,
    message:
      kind === 'register'
        ? 'Pendaftaran berhasil. Silakan cek email untuk verifikasi atau langsung masuk jika verifikasi dinonaktifkan.'
        : kind === 'forgot'
          ? 'Tautan reset password telah dikirim ke email Anda.'
          : 'Password berhasil diperbarui.',
  };
}

export async function logout() {
  if (configured()) {
    const client = await db();
    await client.auth.signOut();
  }
  revalidatePath('/', 'layout');
  redirect('/login');
}

export async function uploadImage(form: FormData) {
  if (!configured()) return { error: 'Supabase belum terhubung.' };
  const user = await profile();
  if (!user) return { error: 'Silakan masuk kembali.' };
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'File gambar tidak ditemukan.' };
  }
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { error: 'Ukuran gambar maksimal 5 MB.' };
  }
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return { error: 'Format gambar harus JPG, PNG, WebP, atau GIF.' };
  }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const folder = String(form.get('folder') || 'evidence').replace(/[^a-zA-Z0-9/_-]/g, '') || 'evidence';
  const filePath = `${folder}/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const client = await db();
  const writer = adminClient() || client;
  const bucket = String(form.get('bucket') || 'evidence');
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await writer.storage.from(bucket).upload(filePath, arrayBuffer, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    return { error: error.message || 'Gagal mengunggah gambar.' };
  }
  return { success: true, path: filePath, file_path: filePath };
}