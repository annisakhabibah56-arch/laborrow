import { Calendar } from './calendar';
import Link from 'next/link';
import { rows, type Row, dateTime, signedImage } from '@/lib/data';
import { canManageLab, isGuruTik, isLabManager } from '@/lib/inventory-structures';
import { DataForm, ExportButtons, Empty, PageTitle, Badge, type Field } from './ui';

const opts = (data: Row[], label = 'name') => data.map((r) => ({ value: r.id, label: String(r[label]) }));
const select = (name: string, label: string, options: { value: string; label: string }[], required = true): Field => ({
  name,
  label,
  options,
  required,
});
const field = (name: string, label: string, type = 'text', required = true): Field => ({ name, label, type, required });
const statuses = (values: string[]) => values.map((v) => ({ value: v, label: v }));

const roleLabels: Record<string, string> = {
  admin: 'Admin',
  petugas: 'Petugas Lab',
  guru: 'Guru',
  siswa: 'Murid',
};

function resolveNotificationStatus(
  notif: Row,
  maps: {
    borrowingsById: Map<string, Row>;
    schedulesById: Map<string, Row>;
    damageById: Map<string, Row>;
  }
): string {
  const refId = notif.reference_id ? String(notif.reference_id) : '';
  const titleLower = String(notif.title || '').toLowerCase();
  if (notif.type === 'borrowing' && refId) {
    const b = maps.borrowingsById.get(refId);
    if (b?.status) return String(b.status);
  }
  if (notif.type === 'schedule' && refId) {
    const s = maps.schedulesById.get(refId);
    if (s?.status) {
      if (s.status === 'scheduled') return 'Approved';
      if (s.status === 'completed') return 'Completed';
      if (s.status === 'cancelled') return 'Dibatalkan';
      return String(s.status);
    }
  }
  if (notif.type === 'damage' && refId) {
    const d = maps.damageById.get(refId);
    if (d?.status) return String(d.status);
  }
  for (const knownStatus of [
    'Completed',
    'Returned',
    'Return Requested',
    'Borrowed',
    'Ready for Pickup',
    'Approved',
    'Rejected',
    'Cancelled',
    'Resolved',
    'In Repair',
    'Reviewing',
    'Closed',
  ]) {
    if (titleLower.includes(knownStatus.toLowerCase())) {
      return knownStatus;
    }
  }
  if (titleLower.includes('selesai')) return 'Completed';
  if (titleLower.includes('disetujui') || titleLower.includes('aktif')) return 'Approved';
  if (titleLower.includes('ditolak')) return 'Rejected';
  if (titleLower.includes('dibatalkan')) return 'Dibatalkan';
  return notif.is_read ? 'Completed' : 'Pending';
}

const sectionMeta: Record<
  string,
  {
    title: string;
    description: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptySub: string;
  }
> = {
  inventory: {
    title: 'Manajemen Inventaris',
    description: 'Kelola daftar alat praktikum, stok unit, dan lokasi penyimpanan sesuai laboratorium wewenang Anda.',
    searchPlaceholder: 'Cari nama alat atau kode inventaris…',
    emptyTitle: 'Belum ada alat inventaris terdaftar.',
    emptySub: 'Klik "Tambah data" untuk menambahkan alat praktikum ke laboratorium.',
  },
  laboratories: {
    title: 'Data Laboratorium',
    description: 'Kelola daftar ruang laboratorium sekolah beserta penanggung jawabnya.',
    searchPlaceholder: 'Cari nama atau kode laboratorium…',
    emptyTitle: 'Belum ada ruang laboratorium terdaftar.',
    emptySub: 'Data ruang laboratorium akan tampil di sini dan terhubung ke denah sekolah.',
  },
  categories: {
    title: 'Kategori Alat',
    description: 'Kelompokkan instrumen praktikum agar mudah dicari di katalog.',
    searchPlaceholder: 'Cari nama kategori…',
    emptyTitle: 'Belum ada kategori alat.',
    emptySub: 'Tambahkan kategori baru untuk mengelompokkan inventaris.',
  },
  schedules: {
    title: 'Jadwal Laboratorium',
    description:
      'Kalender & verifikasi pemakaian ruang lab oleh penanggung jawab laboratorium agar tidak terjadi bentrok jadwal.',
    searchPlaceholder: 'Cari kegiatan, kelas, atau mata pelajaran…',
    emptyTitle: 'Belum ada jadwal pemakaian laboratorium.',
    emptySub: 'Semua ruang lab saat ini kosong. Ajukan pemakaian lewat menu Pinjam Ruang Lab.',
  },
  damage: {
    title: 'Laporan Kerusakan & Kehilangan',
    description:
      'Laporkan alat rusak/hilang. Saat diverifikasi petugas, unit rusak otomatis dipotong dari stok siap pinjam.',
    searchPlaceholder: 'Cari nama alat atau deskripsi kerusakan…',
    emptyTitle: 'Belum ada laporan kerusakan alat.',
    emptySub: 'Semua alat dalam kondisi baik. Gunakan tombol di atas jika menemukan kendala pada alat.',
  },
  maintenance: {
    title: 'Pemeliharaan & Kalibrasi',
    description: 'Catat riwayat perbaikan dan pemulihan stok unit alat yang telah selesai diperbaiki.',
    searchPlaceholder: 'Cari jenis pemeliharaan atau tindakan…',
    emptyTitle: 'Belum ada riwayat pemeliharaan tercatat.',
    emptySub: 'Catatan pemeriksaan berkala dan perbaikan alat akan muncul di sini.',
  },
  users: {
    title: 'Manajemen Pengguna',
    description: 'Atur peran warga sekolah (Admin, Petugas Lab, Guru, atau Murid) dan status keaktifan akun.',
    searchPlaceholder: 'Cari nama, email, atau kelas pengguna…',
    emptyTitle: 'Belum ada pengguna terdaftar.',
    emptySub: 'Akun yang mendaftar akan muncul di daftar ini.',
  },
  notifications: {
    title: 'Notifikasi',
    description:
      'Pemberitahuan sesuai akun dan laboratorium wewenang Anda terkait peminjaman alat, jadwal ruang lab, dan laporan kerusakan.',
    searchPlaceholder: 'Cari isi notifikasi…',
    emptyTitle: 'Belum ada notifikasi.',
    emptySub: 'Pemberitahuan akan muncul otomatis sesuai aktivitas akun atau laboratorium wewenang Anda.',
  },
  activity: {
    title: 'Log Aktivitas Sistem',
    description: 'Rekam jejak seluruh perubahan data inventaris dan transaksi peminjaman.',
    searchPlaceholder: 'Cari aktivitas atau pelaku…',
    emptyTitle: 'Belum ada log aktivitas tercatat.',
    emptySub: 'Setiap transaksi dan perubahan data akan tercatat otomatis di sini.',
  },
};

export async function Management({
  section,
  params,
  user,
}: {
  section: string;
  params: Record<string, string | undefined>;
  user: Row;
}) {
  const tables: Record<string, string> = {
    inventory: 'inventory',
    laboratories: 'laboratories',
    categories: 'categories',
    schedules: 'schedules',
    damage: 'damage_reports',
    maintenance: 'maintenance_records',
    users: 'profiles',
    notifications: 'notifications',
    activity: 'activity_logs',
  };
  const meta = sectionMeta[section] || {
    title: section,
    description: 'Kelola data sekolah.',
    searchPlaceholder: 'Cari data…',
    emptyTitle: 'Belum ada data tercatat.',
    emptySub: 'Data akan muncul setelah ditambahkan ke sistem.',
  };
  const table = tables[section];
  let data = await rows(table);
  const allLabs = await rows('laboratories');
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const labById = new Map<string, Row>(labs.map((l) => [String(l.id), l]));
  const validLabIds = new Set(labs.map((l) => l.id));
  const rawInv = ['damage', 'maintenance', 'inventory', 'notifications'].includes(section) ? await rows('inventory') : [];
  const inv = rawInv.filter((i) => validLabIds.has(i.laboratory_id));
  const invById = new Map<string, Row>(inv.map((i) => [String(i.id), i]));
  let borrowingsById = new Map<string, Row>();
  let schedulesById = new Map<string, Row>();
  let damageById = new Map<string, Row>();

  if (section === 'laboratories') {
    data = data.filter((r) => r.laboratory_code !== 'SRV');
  } else if (section === 'inventory' || section === 'schedules') {
    data = data.filter((r) => validLabIds.has(r.laboratory_id));
  } else if (section === 'damage' || section === 'maintenance') {
    const validInvIds = new Set(inv.map((i) => i.id));
    data = data.filter((r) => validInvIds.has(r.inventory_id));
  } else if (section === 'notifications') {
    const [allBorrowings, allSchedules, allDamage] = await Promise.all([
      rows('borrowings'),
      rows('schedules'),
      rows('damage_reports'),
    ]);
    borrowingsById = new Map(allBorrowings.map((b) => [String(b.id), b]));
    schedulesById = new Map(allSchedules.map((s) => [String(s.id), s]));
    damageById = new Map(allDamage.map((d) => [String(d.id), d]));
    const manager = isLabManager(user as any);
    const isAdmin = user.role === 'admin';
    data = data.filter((n) => {
      if (n.user_id === user.id) return true;
      if (!manager) return false;
      if (isAdmin) return true;
      const refId = n.reference_id ? String(n.reference_id) : '';
      if (n.type === 'borrowing' && refId) {
        const b = borrowingsById.get(refId);
        if (!b) return false;
        return canManageLab(user as any, labById.get(String(b.laboratory_id)) as any);
      }
      if (n.type === 'schedule' && refId) {
        const s = schedulesById.get(refId);
        if (!s) return false;
        return canManageLab(user as any, labById.get(String(s.laboratory_id)) as any);
      }
      if (n.type === 'damage' && refId) {
        const d = damageById.get(refId);
        if (d) {
          const item = invById.get(String(d.inventory_id));
          return canManageLab(user as any, labById.get(String(item?.laboratory_id)) as any);
        }
        const b = borrowingsById.get(refId);
        if (b) {
          return canManageLab(user as any, labById.get(String(b.laboratory_id)) as any);
        }
      }
      return false;
    });
  }

  if (section === 'damage') {
    await Promise.all(
      data.map(async (r) => {
        r.signed_image = await signedImage('damage', r.image);
      })
    );
  }

  const cats = section === 'inventory' ? await rows('categories') : [];
  const editing = params.edit ? data.find((r) => r.id === params.edit) : undefined;
  const showForm = params.new === '1' || !!editing;
  const staff = isLabManager(user as any);
  const managedLabs = labs.filter((l) => canManageLab(user as any, l as any));
  let fields: Field[] = [];

  if (section === 'inventory') {
    fields = [
      field('name', 'Nama barang'),
      field('inventory_code', 'Kode inventaris'),
      select('laboratory_id', 'Laboratorium', opts(managedLabs)),
      select('category_id', 'Kategori', opts(cats)),
      field('brand', 'Merek', 'text', false),
      field('model', 'Model', 'text', false),
      field('total_stock', 'Total unit', 'number'),
      select(
        'condition_status',
        'Kondisi',
        statuses(['Baik', 'Sangat Baik', 'Perlu Pemeriksaan', 'Rusak Ringan', 'Rusak Berat', 'Dalam Perbaikan'])
      ),
      field('storage_location', 'Lokasi penyimpanan'),
      field('procurement_date', 'Tanggal pengadaan', 'date', false),
      select('status', 'Status', statuses(['active', 'inactive', 'repair'])),
      field('description', 'Deskripsi', 'textarea', false),
      { name: 'image', label: 'Foto barang', type: 'image', bucket: 'inventory' },
    ];
  }

  if (section === 'laboratories') {
    const users = await rows('profiles');
    fields = [
      field('name', 'Nama laboratorium'),
      field('laboratory_code', 'Kode'),
      field('type', 'Jenis'),
      field('building', 'Gedung', 'text', false),
      field('floor', 'Lantai', 'text', false),
      field('room_number', 'Nomor ruang', 'text', false),
      field('capacity', 'Kapasitas', 'number'),
      select(
        'responsible_user_id',
        'Petugas / Guru penanggung jawab',
        opts(users.filter((u) => u.role === 'admin' || u.role === 'petugas' || (u.role === 'guru' && isGuruTik(u as any)))),
        false
      ),
      select('status', 'Status', statuses(['active', 'inactive'])),
      field('description', 'Deskripsi', 'textarea', false),
    ];
  }

  if (section === 'categories') {
    fields = [field('name', 'Nama kategori'), field('description', 'Deskripsi', 'textarea', false)];
  }

  if (section === 'schedules') {
    const users = await rows('profiles');
    fields = [
      select('laboratory_id', 'Laboratorium', opts(labs)),
      select('user_id', 'Penanggung jawab', opts(users)),
      field('activity_name', 'Nama kegiatan'),
      field('subject_name', 'Mata pelajaran', 'text', false),
      field('class_name', 'Kelas', 'text', false),
      field('start_datetime', 'Mulai (WIB)', 'datetime-local'),
      field('end_datetime', 'Selesai (WIB)', 'datetime-local'),
      select('status', 'Status', [
        { value: 'Pending', label: 'Menunggu persetujuan' },
        { value: 'scheduled', label: 'Disetujui / Terjadwal' },
        { value: 'completed', label: 'Selesai' },
        { value: 'Rejected', label: 'Ditolak' },
        { value: 'cancelled', label: 'Dibatalkan' },
      ]),
      field('description', 'Keterangan', 'textarea', false),
    ];
  }

  if (section === 'damage') {
    fields = editing
      ? [
          select('status', 'Status penanganan (Reviewing / In Repair otomatis mengurangi stok siap pinjam)', [
            { value: 'Pending', label: 'Pending (Menunggu pemeriksaan)' },
            { value: 'Reviewing', label: 'Reviewing (Sedang diperiksa — potong stok siap pinjam)' },
            { value: 'In Repair', label: 'In Repair (Dalam perbaikan — potong stok siap pinjam)' },
            { value: 'Resolved', label: 'Resolved (Selesai diperbaiki)' },
            { value: 'Closed', label: 'Closed (Ditutup)' },
          ]),
          field('handling_notes', 'Catatan penanganan petugas', 'textarea'),
        ]
      : [
          select('inventory_id', 'Inventaris', opts(inv)),
          select(
            'report_type',
            'Jenis laporan',
            statuses([
              'Kerusakan',
              'Kehilangan',
              'Tidak dapat digunakan',
              'Membutuhkan pemeriksaan',
              'Membutuhkan perbaikan',
            ])
          ),
          { ...field('affected_quantity', 'Jumlah unit terdampak', 'number'), value: 1, min: 1 },
          field('description', 'Deskripsi kejadian', 'textarea'),
          { name: 'image', label: 'Foto bukti', type: 'image', bucket: 'damage' },
        ];
  }

  if (section === 'maintenance') {
    fields = [
      select(
        'inventory_id',
        'Inventaris (sesuai lab wewenang Anda)',
        opts(inv.filter((i) => canManageLab(user as any, labs.find((l) => l.id === i.laboratory_id) as any)))
      ),
      select(
        'maintenance_type',
        'Jenis pemeliharaan',
        statuses(['Pemeriksaan rutin', 'Pembersihan', 'Perbaikan', 'Penggantian komponen', 'Kalibrasi'])
      ),
      field('action_description', 'Tindakan', 'textarea'),
      field('cost', 'Biaya (Rp)', 'number', false),
      select(
        'condition_after',
        'Kondisi setelah pemeriksaan',
        statuses(['Baik', 'Sangat Baik', 'Perlu Pemeriksaan', 'Rusak Ringan', 'Rusak Berat', 'Dalam Perbaikan'])
      ),
      { ...field('recovered_quantity', 'Unit rusak yang telah pulih & siap pinjam kembali', 'number'), value: 0, min: 0 },
      field('maintenance_date', 'Tanggal pemeriksaan', 'date'),
      field('next_maintenance_date', 'Pemeriksaan selanjutnya', 'date', false),
      field('notes', 'Catatan', 'textarea', false),
    ];
  }

  if (section === 'users') {
    fields = [
      select('role', 'Peran Pengguna', [
        { value: 'admin', label: 'Admin' },
        { value: 'petugas', label: 'Petugas Lab' },
        { value: 'guru', label: 'Guru' },
        { value: 'siswa', label: 'Murid' },
      ]),
      {
        ...field('class_name', 'Kelas / Mata Pelajaran', 'text', false),
        hint: 'Contoh: XI IPA 1 (Murid) atau Guru TIK / Guru Fisika (Guru)',
      },
      select('status', 'Status akun', [
        { value: 'active', label: 'Aktif' },
        { value: 'inactive', label: 'Nonaktif' },
      ]),
    ];
  }

  fields = fields.map((f) => ({
    ...f,
    value:
      editing?.[f.name] != null
        ? f.type === 'datetime-local'
          ? new Date(new Date(editing[f.name]).getTime() + 7 * 60 * 60000).toISOString().slice(0, 16)
          : editing[f.name]
        : (f.value ?? (f.options?.[0]?.value || '')),
  }));

  const writable =
    section === 'damage'
      ? true
      : section === 'schedules'
        ? user.role === 'admin'
        : section === 'inventory' || section === 'maintenance'
          ? managedLabs.length > 0
          : staff;
  const canAdd = writable && !['users', 'notifications', 'activity', 'schedules'].includes(section);

  let filtered = data.filter((r) => !params.q || JSON.stringify(r).toLowerCase().includes(params.q.toLowerCase()));
  if (params.lab) filtered = filtered.filter((r) => r.laboratory_id === params.lab);
  if (params.from) filtered = filtered.filter((r) => String(r.start_datetime || r.created_at) >= params.from!);
  if (params.to) filtered = filtered.filter((r) => String(r.start_datetime || r.created_at) < params.to! + 'T23:59:59');

  const actionButton =
    section === 'schedules' ? (
      <Link href="/app/book-lab" className="button primary">
        Pinjam Ruang Lab
      </Link>
    ) : canAdd ? (
      <Link href={'/app/' + section + '?new=1'} className="button primary">
        {section === 'damage' ? 'Buat laporan baru' : 'Tambah data'}
      </Link>
    ) : undefined;

  return (
    <>
      <PageTitle title={meta.title} description={meta.description} action={actionButton} />
      {showForm && writable && (
        <div className="card section">
          <h2>
            {editing ? 'Perbarui' : 'Tambah'} {meta.title}
          </h2>
          <DataForm
            key={editing?.id || 'new'}
            kind={section === 'users' ? 'users' : section === 'damage' && editing ? 'damage_status' : table}
            id={editing?.id}
            fields={fields}
            after={'/app/' + section}
          />
        </div>
      )}
      <form className="filters">
        <input name="q" aria-label="Pencarian" placeholder={meta.searchPlaceholder} defaultValue={params.q} />
        {section === 'schedules' && (
          <>
            <select aria-label="Laboratorium" name="lab" defaultValue={params.lab}>
              <option value="">Semua laboratorium</option>
              {labs.map((l) => (
                <option value={l.id} key={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <input type="date" name="from" aria-label="Dari tanggal" defaultValue={params.from} />
            <input type="date" name="to" aria-label="Sampai tanggal" defaultValue={params.to} />
          </>
        )}
        <button className="button">Cari</button>
      </form>
      {section === 'schedules' && <Calendar events={filtered} labs={labs} />}
      <div className="card">
        {!filtered.length ? (
          <Empty text={meta.emptyTitle} subtext={meta.emptySub} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{section === 'notifications' ? 'Pemberitahuan' : 'Data'}</th>
                  <th>{section === 'notifications' ? 'Detail' : 'Informasi'}</th>
                  <th>Status / Waktu</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered
                  .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
                  .map((r) => {
                    const itemLab =
                      section === 'inventory' || section === 'schedules'
                        ? labs.find((l) => l.id === r.laboratory_id)
                        : section === 'damage'
                          ? labs.find((l) => l.id === inv.find((x) => x.id === r.inventory_id)?.laboratory_id)
                          : undefined;
                    const canEditRow =
                      section === 'users'
                        ? user.role === 'admin' && r.id !== user.id
                        : section === 'inventory' || section === 'damage'
                          ? canManageLab(user as any, itemLab as any)
                          : writable && !['activity', 'maintenance', 'notifications', 'schedules'].includes(section);
                    const canVerifySchedule =
                      section === 'schedules' &&
                      r.status === 'Pending' &&
                      canManageLab(user as any, itemLab as any) &&
                      (user.role === 'admin' || r.user_id !== user.id);
                    const notifStatus =
                      section === 'notifications'
                        ? resolveNotificationStatus(r, { borrowingsById, schedulesById, damageById })
                        : '';
                    return (
                      <tr key={r.id}>
                        <td>
                          {r.signed_image && (
                            <a href={r.signed_image} target="_blank" rel="noreferrer">
                              <img
                                src={r.signed_image}
                                alt="Bukti laporan"
                                style={{ width: 80, height: 60, objectFit: 'cover' }}
                              />
                            </a>
                          )}
                          <strong>
                            {r.name || r.activity_name || r.title || r.maintenance_type || r.report_type || r.activity}
                          </strong>
                          <small>
                            {r.inventory_code ||
                              r.laboratory_code ||
                              r.email ||
                              r.description ||
                              r.action_description}
                          </small>
                        </td>
                        <td>
                          {section === 'inventory'
                            ? `${r.available_stock} / ${r.total_stock} unit tersedia · ${labs.find((l) => l.id === r.laboratory_id)?.name || ''}`
                            : section === 'schedules'
                              ? `${labs.find((l) => l.id === r.laboratory_id)?.name} · Kelas ${r.class_name || '—'} · ${dateTime(r.start_datetime)} – ${dateTime(r.end_datetime)}`
                              : section === 'users'
                                ? `${roleLabels[r.role] || r.role}${r.class_name ? ' · ' + r.class_name : ''}`
                                : section === 'damage'
                                  ? `${inv.find((x) => x.id === r.inventory_id)?.name || 'Alat'} (${r.affected_quantity || 1} unit) · ${r.handling_notes || 'Belum ditangani'}`
                                  : r.message || r.handling_notes || r.storage_location || r.type || '—'}
                        </td>
                        <td>
                          {section === 'notifications' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <Badge status={notifStatus} />
                              <small style={{ color: '#71717a' }}>
                                {r.is_read ? 'Sudah dibaca' : 'Belum dibaca'}
                                {r.created_at ? ` · ${dateTime(r.created_at)}` : ''}
                              </small>
                            </div>
                          ) : section === 'schedules' ? (
                            <Badge
                              status={
                                r.status === 'scheduled'
                                  ? 'Approved'
                                  : r.status === 'completed'
                                    ? 'Completed'
                                    : r.status === 'Pending'
                                      ? 'Pending'
                                      : r.status === 'cancelled'
                                        ? 'Dibatalkan'
                                        : 'Rejected'
                              }
                            />
                          ) : r.status ? (
                            <Badge status={r.status} />
                          ) : r.created_at ? (
                            dateTime(r.created_at)
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          {section === 'notifications' ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <Link
                                className="text-link"
                                href={
                                  r.type === 'borrowing' && r.reference_id
                                    ? '/app/borrowings/' + r.reference_id
                                    : r.type === 'schedule'
                                      ? '/app/book-lab'
                                      : r.type === 'damage'
                                        ? '/app/damage'
                                        : '/app/school-map'
                                }
                              >
                                Buka
                              </Link>
                              {!r.is_read && <DataForm kind="notification" id={r.id} fields={[]} submit="Tandai dibaca" />}
                            </div>
                          ) : section === 'schedules' ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                              {canVerifySchedule && (
                                <>
                                  <DataForm
                                    kind="lab_schedule_status"
                                    id={r.id}
                                    submit="Setujui"
                                    fields={[
                                      {
                                        name: 'status',
                                        label: 'Status',
                                        value: 'scheduled',
                                        options: [{ value: 'scheduled', label: 'Setujui' }],
                                      },
                                    ]}
                                  />
                                  <DataForm
                                    kind="lab_schedule_status"
                                    id={r.id}
                                    submit="Tolak"
                                    fields={[
                                      {
                                        name: 'status',
                                        label: 'Status',
                                        value: 'Rejected',
                                        options: [{ value: 'Rejected', label: 'Tolak' }],
                                      },
                                    ]}
                                  />
                                </>
                              )}
                              {user.role === 'admin' && (
                                <Link className="text-link" href={'/app/schedules?edit=' + r.id}>
                                  Kelola
                                </Link>
                              )}
                            </div>
                          ) : canEditRow ? (
                            <Link className="text-link" href={'/app/' + section + '?edit=' + r.id}>
                              Kelola
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export async function Reports({
  params,
  user,
}: {
  params: Record<string, string | undefined>;
  user?: Row;
}) {
  const types: Record<string, string> = {
    borrowings: 'Transaksi peminjaman alat',
    returns: 'Pengembalian alat',
    schedules: 'Pemakaian ruang laboratorium',
    damage_reports: 'Kerusakan / kehilangan',
    maintenance_records: 'Pemeliharaan & kalibrasi',
    inventory: 'Stok inventaris aktif',
  };
  const type = params.type && types[params.type] ? params.type : 'borrowings';
  let data = await rows(type);
  const allLabs = await rows('laboratories');
  const baseLabs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const labs = user ? baseLabs.filter((l) => canManageLab(user as any, l as any)) : baseLabs;
  const allowedLabIds = new Set(labs.map((l) => l.id));
  const rawInv = await rows('inventory');
  const inv = rawInv.filter((i) => allowedLabIds.has(i.laboratory_id));
  const validInvIds = new Set(inv.map((i) => i.id));
  const profiles = await rows('profiles');
  const allBorrowings = type === 'returns' ? await rows('borrowings') : [];
  const allowedBorrowingIds = new Set(
    allBorrowings.filter((b) => allowedLabIds.has(b.laboratory_id)).map((b) => b.id)
  );

  if (type === 'inventory' || type === 'schedules' || type === 'borrowings') {
    data = data.filter((r) => allowedLabIds.has(r.laboratory_id));
  } else if (type === 'damage_reports' || type === 'maintenance_records') {
    data = data.filter((r) => validInvIds.has(r.inventory_id));
  } else if (type === 'returns') {
    data = data.filter((r) => allowedBorrowingIds.has(r.borrowing_id));
  }

  if (params.lab) {
    data = data.filter(
      (r) => (r.laboratory_id || inv.find((i) => i.id === r.inventory_id)?.laboratory_id) === params.lab
    );
  }
  if (params.status) data = data.filter((r) => String(r.status || '').toLowerCase() === params.status!.toLowerCase());
  if (params.q) data = data.filter((r) => JSON.stringify(r).toLowerCase().includes(params.q!.toLowerCase()));
  if (params.from) data = data.filter((r) => String(r.created_at) >= params.from!);
  if (params.to) data = data.filter((r) => String(r.created_at) < params.to! + 'T23:59:59');

  const labName = (id?: string) => labs.find((l) => l.id === id)?.name || '—';
  const userName = (id?: string) => profiles.find((p) => p.id === id)?.name || '—';
  const invName = (id?: string) => inv.find((i) => i.id === id)?.name || '—';

  const summaryCards =
    type === 'borrowings'
      ? [
          ['Total Transaksi', data.length],
          ['Menunggu ACC', data.filter((r) => r.status === 'Pending').length],
          [
            'Sedang Dipinjam',
            data.filter((r) => ['Approved', 'Ready for Pickup', 'Borrowed', 'Return Requested'].includes(r.status))
              .length,
          ],
          ['Selesai Dikembalikan', data.filter((r) => ['Returned', 'Completed'].includes(r.status)).length],
        ]
      : type === 'schedules'
        ? [
            ['Total Pengajuan Ruang', data.length],
            ['Menunggu ACC', data.filter((r) => r.status === 'Pending').length],
            ['Disetujui / Terjadwal', data.filter((r) => r.status === 'scheduled').length],
            ['Selesai', data.filter((r) => r.status === 'completed').length],
          ]
        : type === 'inventory'
          ? [
              ['Jenis Alat', data.length],
              ['Total Unit', data.reduce((a, r) => a + Number(r.total_stock || 0), 0)],
              ['Unit Tersedia', data.reduce((a, r) => a + Number(r.available_stock || 0), 0)],
              ['Rusak / Perawatan', data.reduce((a, r) => a + Number(r.unavailable_stock || 0), 0)],
            ]
          : [['Total Data', data.length]];

  return (
    <>
      <PageTitle
        title="Laporan & statistik"
        description="Statistik transaksi peminjaman alat, pengembalian, dan pemakaian ruang laboratorium sesuai wewenang Anda."
        action={<ExportButtons rows={data} name={'laborrow-' + type} />}
      />
      <div className="stats">
        {summaryCards.map(([label, val]) => (
          <div key={String(label)} className="stat card">
            <span className="stat-label">{String(label)}</span>
            <strong>{String(val)}</strong>
          </div>
        ))}
      </div>
      <form className="filters">
        <select name="type" aria-label="Jenis laporan" defaultValue={type}>
          {Object.entries(types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select name="lab" aria-label="Laboratorium" defaultValue={params.lab}>
          <option value="">{user?.role === 'admin' ? 'Semua laboratorium' : 'Semua lab wewenang Anda'}</option>
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <input name="q" aria-label="Cari data" placeholder="Cari kode, nama, kegiatan…" defaultValue={params.q} />
        <input name="status" aria-label="Status" placeholder="Filter status…" defaultValue={params.status} />
        <input name="from" type="date" aria-label="Dari tanggal" defaultValue={params.from} />
        <input name="to" type="date" aria-label="Sampai tanggal" defaultValue={params.to} />
        <button className="button primary">Terapkan</button>
      </form>
      <div className="card">
        <h2>
          {types[type]} · {data.length} data
        </h2>
        {data.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode / Judul</th>
                  <th>Detail Utama</th>
                  <th>Peminjam / Lab</th>
                  <th>Waktu</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data
                  .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
                  .map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>
                          {r.borrowing_code ||
                            r.inventory_code ||
                            r.activity_name ||
                            r.report_type ||
                            r.maintenance_type ||
                            r.id.slice(0, 8)}
                        </strong>
                        <small>{r.name || r.purpose || r.description || r.action_description || '—'}</small>
                      </td>
                      <td>
                        {type === 'inventory'
                          ? `${r.available_stock} / ${r.total_stock} unit tersedia (${r.condition_status})`
                          : type === 'schedules'
                            ? `Kelas ${r.class_name || '—'} · Guru: ${r.teacher_name || '—'}`
                            : type === 'damage_reports'
                              ? `${invName(r.inventory_id)} (${r.affected_quantity || 1} unit)`
                              : type === 'maintenance_records'
                                ? `${invName(r.inventory_id)} · Kondisi: ${r.condition_after || '—'}`
                                : type === 'returns'
                                  ? `Kondisi kembali: ${r.condition_status || '—'}${r.notes ? ' · ' + r.notes : ''}`
                                  : r.subject_name || r.purpose || '—'}
                      </td>
                      <td>
                        {type === 'inventory' || type === 'schedules'
                          ? labName(r.laboratory_id)
                          : type === 'borrowings'
                            ? userName(r.user_id)
                            : r.user_id
                              ? userName(r.user_id)
                              : r.reported_by
                                ? userName(r.reported_by)
                                : '—'}
                      </td>
                      <td>{r.created_at ? dateTime(r.created_at) : '—'}</td>
                      <td>{r.status ? <Badge status={r.status} /> : '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            text={`Belum ada data ${types[type].toLowerCase()}.`}
            subtext="Statistik dan tabel akan otomatis terisi setelah ada transaksi dari peminjam."
          />
        )}
      </div>
      <p className="muted">Cetak / PDF menggunakan dialog cetak browser. CSV dapat dibuka di Excel.</p>
    </>
  );
}