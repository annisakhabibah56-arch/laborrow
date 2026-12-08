import Link from 'next/link';
import {
  Package,
  ClipboardCheck,
  FlaskConical,
  Search,
  MapPin,
  Clock3,
  Plus,
  CheckCircle2,
  Monitor,
  Microscope,
  Beaker,
  ShieldCheck,
  DoorOpen,
  ListChecks,
  Network,
  ArrowLeft,
} from 'lucide-react';
import { configured, db } from '@/lib/supabase/server';
import { rows, dateTime, labels, overdue, signedImage, type Row } from '@/lib/data';
import { originalLabs } from '@/lib/map-data';
import {
  canManageLab,
  isLabManager,
  type InventoryRecord,
  type NamedRecord,
} from '@/lib/inventory-structures';
import { DataForm, ExportButtons } from './ui';
import { SchoolMap, type MapLoanTrack, type MapScheduleTrack } from './map';
import { ScaledSchoolMap } from './scaled-map';
import { BorrowingDraft } from './borrowing-draft';
import { InventoryExplorer } from './inventory-explorer';

export type WorkflowMode = 'history' | 'verification' | 'returns';

// Hapus arsip riwayat HANYA untuk Admin
function canDeleteHistory(user?: Row | null): boolean {
  return Boolean(user && user.role === 'admin');
}

// Hanya Admin, Petugas Lab (Lab IPA), dan Guru TIK (Lab Komputer) yang dapat memverifikasi pengembalian
function canInspectReturn(user: Row, lab?: Row | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return canManageLab(user as any, lab as any);
}

function parseEvidenceList(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === 'string' && v.length > 0);
  const str = String(raw).trim();
  if (!str) return [];
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string' && v.length > 0);
    }
  } catch {
    // single path string
  }
  return [str];
}

export function PageTitle({
  eyebrow = 'LABORROW WORKSPACE',
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Empty({
  text = 'Belum ada data tercatat.',
  subtext = 'Data akan muncul setelah ditambahkan ke sistem.',
}: {
  text?: string;
  subtext?: string;
}) {
  return (
    <div className="empty">
      <Package size={32} />
      <h3>{text}</h3>
      <p>{subtext}</p>
    </div>
  );
}

export function Badge({ status }: { status: string }) {
  return (
    <span
      className={
        'badge ' +
        (['Completed', 'active', 'Baik', 'Sangat Baik'].includes(status)
          ? 'green'
          : ['Rejected', 'Overdue', 'Rusak Berat', 'Hilang', 'cancelled', 'Dibatalkan'].includes(status)
            ? 'red'
            : ['Pending', 'repair', 'Return Requested', 'scheduled'].includes(status)
              ? 'amber'
              : 'blue')
      }
    >
      {labels[status] || status}
    </span>
  );
}

export function SetupNotice() {
  return (
    <div className="notice setup-notice">
      <ShieldCheck size={23} />
      <div>
        <strong>Hubungkan Supabase untuk mulai menggunakan LABORROW</strong>
        <p>Database belum dikonfigurasi. Inventaris, akun, dan transaksi belum tersedia.</p>
      </div>
      <Link className="button" href="/setup">
        Panduan konfigurasi
      </Link>
    </div>
  );
}

export async function Home() {
  const ready = configured();
  const allLabs = ready ? await rows('laboratories') : [];
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const srvIds = new Set(allLabs.filter((l) => l.laboratory_code === 'SRV').map((l) => l.id));
  const inv = ready ? (await rows('inventory')).filter((i) => !srvIds.has(i.laboratory_id)) : [];
  return (
    <>
      <section className="hero page-width">
        <div>
          <div className="pill">
            <FlaskConical size={16} /> SMART LABORATORY MANAGEMENT
          </div>
          <h1>
            Borrow Better. <br />
            <span>Learn Smarter.</span>
          </h1>
          <p>
            Satu tempat untuk alat, ruang, dan jadwal praktikum. <br />
            Kelola laboratorium sekolah dengan lebih teratur dan mudah dipantau.
          </p>
          <div className="actions">
            <Link className="button primary large" href="/catalog">
              Jelajahi inventaris
            </Link>
            <Link className="button large" href="/school-map">
              Lihat denah sekolah
            </Link>
          </div>
          <div className="hero-note">
            <ShieldCheck size={18} /> Untuk murid, guru, petugas lab, dan admin sekolah
          </div>
        </div>
        <div className="hero-art">
          <div className="art-grid" />
          <span className="art-tag">LEARNING, WELL EQUIPPED.</span>
          <div className="glass-panel">
            <FlaskConical size={95} strokeWidth={1.1} />
            <span>
              LAB<span className="thin">ORROW</span>
            </span>
            <small>
              Ruang untuk eksperimen. <br />
              Sistem untuk pembelajaran.
            </small>
            <div className="art-instruments">
              <Monitor />
              <Microscope />
              <Beaker />
            </div>
          </div>
          <div className="floating-note">
            <CheckCircle2 size={23} />
            <span>
              Lebih tertata.<small>Lebih siap untuk belajar.</small>
            </span>
          </div>
          <span className="art-bottom">SMART LABORATORY PLATFORM</span>
        </div>
      </section>
      <section className="page-width">
        {!ready ? (
          <SetupNotice />
        ) : (
          <div className="stats">
            {[
              ['Laboratorium', labs.length],
              ['Jenis inventaris', inv.length],
              ['Unit tersedia', inv.reduce((a, i) => a + Number(i.available_stock || 0), 0)],
            ].map(([k, v]) => (
              <div className="stat card" key={String(k)}>
                <small>{String(k)}</small>
                <strong>{String(v)}</strong>
                <span>Data inventaris terdaftar</span>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="page-width section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FASILITAS LABORATORIUM</span>
            <h2>Semua kebutuhan praktikum dalam satu sistem.</h2>
          </div>
          <p>Pengajuan peminjaman alat dan ruang laboratorium yang terdata rapi.</p>
        </div>
        <div className="grid three">
          {[
            {
              icon: Package,
              title: 'Pinjam alat praktikum',
              body: 'Cari alat praktikum, cek ketersediaan stok, dan ajukan peminjaman untuk kegiatan belajar di kelas.',
              link: '/catalog',
              cta: 'Buka katalog',
            },
            {
              icon: DoorOpen,
              title: 'Pinjam ruang lab',
              body: 'Ajukan jadwal pemakaian ruang laboratorium untuk kegiatan praktikum kelas.',
              link: '/app/book-lab',
              cta: 'Pinjam ruang lab',
            },
            {
              icon: MapPin,
              title: 'Denah sekolah',
              body: 'Lihat ketersediaan ruang laboratorium, jadwal penggunaan, dan lokasi alat yang sedang dipinjam.',
              link: '/school-map',
              cta: 'Lihat denah',
            },
          ].map((c) => (
            <article className="feature card" key={c.title}>
              <span className="feature-icon">
                <c.icon size={27} />
              </span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              <Link className="text-link" href={c.link}>
                {c.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export async function Catalog({
  params,
  user,
}: {
  params: Record<string, string | undefined>;
  user?: Row | null;
}) {
  const allLabs = await rows('laboratories');
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const validLabIds = new Set(labs.map((l) => l.id));
  const srvIds = allLabs.filter((l) => l.laboratory_code === 'SRV').map((l) => l.id);
  const cats = await rows('categories');
  const ready = configured();
  const activeTab = params.tab === 'draft' || params.tab === 'explorer' ? params.tab : 'catalog';
  const canAddInventory = Boolean(user && labs.some((l) => canManageLab(user as any, l as any)));
  let items: Row[] = [];
  let allActiveInventory: Row[] = [];
  let total = 0;
  const page = Math.max(1, Number(params.page) || 1);

  if (ready) {
    if (activeTab === 'draft' || activeTab === 'explorer') {
      const rawInv = await rows('inventory');
      allActiveInventory = rawInv.filter((i) => validLabIds.has(i.laboratory_id));
    } else {
      const client = await db();
      let q = client
        .from('inventory')
        .select('*, laboratories(name, laboratory_code), categories(name)', { count: 'exact' })
        .order('name');
      if (srvIds.length > 0) {
        q = q.not('laboratory_id', 'in', `(${srvIds.join(',')})`);
      }
      if (params.q) {
        const term = params.q.replace(/[,%()]/g, ' ').slice(0, 100);
        q = q.or(`name.ilike.%${term}%,inventory_code.ilike.%${term}%`);
      }
      if (params.lab) q = q.eq('laboratory_id', params.lab);
      if (params.category) q = q.eq('category_id', params.category);
      if (params.condition) q = q.eq('condition_status', params.condition);
      if (params.available === 'true') {
        q = q.gt('available_stock', 0).eq('status', 'active').in('condition_status', ['Baik', 'Sangat Baik']);
      }
      const r = await q.range((page - 1) * 12, page * 12 - 1);
      if (r.error) throw new Error('Katalog gagal dimuat');
      items = r.data || [];
      total = r.count || 0;
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="KATALOG LABORATORIUM"
        title="Pinjam alat praktikum"
        description="Pilih alat satuan, susun draf praktikum multi-alat, atau telusuri direktori per laboratorium."
        action={
          <div className="actions">
            <Link className="button" href="/app/book-lab">
              <DoorOpen size={17} /> Pinjam Ruang Lab
            </Link>
            {canAddInventory && (
              <Link className="button primary" href="/app/inventory?new=1">
                <Plus size={18} /> Tambah inventaris
              </Link>
            )}
          </div>
        }
      />
      {!ready && <SetupNotice />}
      <div className="actions section" style={{ marginTop: 0, marginBottom: '20px', flexWrap: 'wrap' }}>
        <Link className={'button ' + (activeTab === 'catalog' ? 'primary' : '')} href="?tab=catalog">
          <Package size={16} /> Katalog Alat
        </Link>
        <Link className={'button ' + (activeTab === 'draft' ? 'primary' : '')} href="?tab=draft">
          <ListChecks size={16} /> Susun Draf Praktikum
        </Link>
        <Link className={'button ' + (activeTab === 'explorer' ? 'primary' : '')} href="?tab=explorer">
          <Network size={16} /> Direktori & Relasi Alat
        </Link>
      </div>
      {activeTab === 'draft' ? (
        user ? (
          <BorrowingDraft inventory={allActiveInventory as InventoryRecord[]} labs={labs as NamedRecord[]} />
        ) : (
          <div className="notice">
            Silakan{' '}
            <Link className="text-link" href="/login">
              masuk ke akun Anda
            </Link>{' '}
            terlebih dahulu untuk menyusun draf peminjaman alat praktikum.
          </div>
        )
      ) : activeTab === 'explorer' ? (
        <InventoryExplorer
          inventory={allActiveInventory as InventoryRecord[]}
          labs={labs as NamedRecord[]}
          categories={cats as NamedRecord[]}
        />
      ) : (
        <>
          <form className="filters">
            <div className="search-input">
              <Search size={19} />
              <input
                name="q"
                aria-label="Cari inventaris"
                placeholder="Cari nama atau kode inventaris…"
                defaultValue={params.q}
              />
            </div>
            <select aria-label="Laboratorium" name="lab" defaultValue={params.lab}>
              <option value="">Semua laboratorium</option>
              {labs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select aria-label="Kategori" name="category" defaultValue={params.category}>
              <option value="">Semua kategori</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select name="condition" aria-label="Kondisi" defaultValue={params.condition}>
              <option value="">Semua kondisi</option>
              {['Baik', 'Sangat Baik', 'Perlu Pemeriksaan', 'Rusak Ringan', 'Rusak Berat', 'Dalam Perbaikan'].map(
                (c) => (
                  <option key={c}>{c}</option>
                )
              )}
            </select>
            <label className="check">
              <input type="checkbox" name="available" value="true" defaultChecked={params.available === 'true'} />{' '}
              Tersedia saja
            </label>
            <button className="button primary">Terapkan</button>
          </form>
          <div className="results-heading">
            <span>{ready ? `${total} alat praktikum ditemukan` : 'Menunggu koneksi database'}</span>
            <span>Pilih alat untuk mengajukan peminjaman</span>
          </div>
          {items.length ? (
            <div className="grid three">
              {items.map((i) => (
                <Link className="inventory-card card" key={i.id} href={'/inventory/' + i.id}>
                  <div className="inventory-photo">
                    {i.image ? (
                      <img src={i.image} alt={i.name} />
                    ) : (
                      <div>
                        <Package size={46} />
                        <small>Foto belum ditambahkan</small>
                      </div>
                    )}
                    <Badge
                      status={
                        i.available_stock > 0 && i.status === 'active'
                          ? i.condition_status
                          : i.status === 'repair'
                            ? 'repair'
                            : 'Tidak tersedia'
                      }
                    />
                  </div>
                  <div className="inventory-info">
                    <small>
                      {i.categories?.name} · {i.inventory_code}
                    </small>
                    <h3>{i.name}</h3>
                    <p>
                      <MapPin size={15} /> {i.laboratories?.name}
                    </p>
                    <div className="inventory-bottom">
                      <span>
                        <strong>{i.available_stock}</strong> / {i.total_stock} tersedia
                      </span>
                      <span className="text-link">Ajukan pinjam →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              text={ready ? 'Belum ada inventaris sesuai pencarian.' : 'Katalog menunggu data sekolah.'}
              subtext="Coba ubah filter pencarian atau laboratorium."
            />
          )}
          <div className="pagination">
            {page > 1 && (
              <Link
                className="button"
                href={
                  '?' +
                  new URLSearchParams({
                    ...(Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<
                      string,
                      string
                    >),
                    page: String(page - 1),
                  })
                }
              >
                Sebelumnya
              </Link>
            )}
            <span>
              Halaman {page} dari {Math.max(1, Math.ceil(total / 12))}
            </span>
            {page * 12 < total && (
              <Link
                className="button"
                href={
                  '?' +
                  new URLSearchParams({
                    ...(Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<
                      string,
                      string
                    >),
                    page: String(page + 1),
                  })
                }
              >
                Berikutnya
              </Link>
            )}
          </div>
        </>
      )}
    </>
  );
}

export async function InventoryDetail({ id, user }: { id: string; user: Row | null }) {
  const client = await db();
  const { data: i } = await client
    .from('inventory')
    .select('*, laboratories(*), categories(name)')
    .eq('id', id)
    .single();
  if (!i || i.laboratories?.laboratory_code === 'SRV') {
    return <Empty text="Inventaris tidak ditemukan atau akses dibatasi." />;
  }
  const { data: maintenance } = await client
    .from('maintenance_records')
    .select('*')
    .eq('inventory_id', id)
    .order('maintenance_date', { ascending: false });
  const backHref = user ? '/app/inventory' : '/catalog';
  const canEdit = Boolean(user && canManageLab(user as any, i.laboratories));
  return (
    <>
      <PageTitle
        title={i.name}
        description={`${i.inventory_code} · ${i.categories?.name}`}
        action={
          <div className="actions">
            <Link className="button" href={backHref}>
              <ArrowLeft size={16} /> Kembali ke Katalog
            </Link>
            {canEdit && (
              <Link className="button" href={'/app/inventory?edit=' + id}>
                Edit inventaris
              </Link>
            )}
          </div>
        }
      />
      <div className="detail-grid" style={{ alignItems: 'start' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden' }}>
          <div
            style={{
              width: '100%',
              height: '300px',
              borderRadius: '14px',
              overflow: 'hidden',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            {i.image ? (
              <img
                src={i.image}
                alt={i.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <Empty text="Foto belum ditambahkan" />
            )}
          </div>
          {i.description && (
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.6, fontSize: '14px' }}>{i.description}</p>
          )}
          <dl style={{ margin: 0 }}>
            {Object.entries({
              Merek: i.brand,
              Model: i.model,
              Laboratorium: i.laboratories?.name,
              Penyimpanan: i.storage_location,
              Kondisi: i.condition_status,
              'Total unit': i.total_stock,
              Tersedia: i.available_stock,
              'Tidak tersedia / rusak': i.unavailable_stock,
              'Sedang dipinjam': Math.max(0, i.total_stock - i.available_stock - i.unavailable_stock),
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{String(v ?? 'Belum dicatat')}</dd>
              </div>
            ))}
          </dl>
          <div style={{ paddingTop: '4px' }}>
            <Link className="text-link" href={'/school-map?lab=' + i.laboratory_id}>
              Lihat posisi laboratorium di denah sekolah →
            </Link>
          </div>
        </div>
        <aside className="card">
          <h2>Ajukan peminjaman alat</h2>
          <p>Isi rincian peminjaman alat praktikum di bawah ini.</p>
          {!user ? (
            <Link href="/login" className="button primary">
              Masuk/Daftar untuk meminjam
            </Link>
          ) : i.available_stock > 0 && i.status === 'active' && ['Baik', 'Sangat Baik'].includes(i.condition_status) ? (
            <>
              <DataForm
                kind="borrow"
                submit="Kirim pengajuan"
                after="/app/returns"
                fields={[
                  { name: 'inventory_id', label: 'Inventaris', options: [{ value: i.id, label: i.name }], value: i.id, required: true },
                  { name: 'quantity', label: 'Jumlah unit', type: 'number', min: 1, max: i.available_stock, value: 1, required: true },
                  { name: 'borrowing_date', label: 'Mulai pinjam (WIB)', type: 'datetime-local', required: true },
                  { name: 'expected_return_date', label: 'Batas kembali (WIB)', type: 'datetime-local', required: true },
                  { name: 'purpose', label: 'Tujuan & ruang kelas penggunaan', type: 'textarea', required: true },
                  { name: 'subject_name', label: 'Mata pelajaran' },
                  { name: 'supervisor_name', label: 'Guru pembimbing' },
                ]}
              />
              <div className="notice" style={{ marginTop: '14px' }}>
                <small style={{ display: 'block', marginBottom: '6px' }}>
                  Butuh meminjam beberapa jenis alat sekaligus dalam satu pengajuan?
                </small>
                <Link className="text-link" href="/app/inventory?tab=draft">
                  <ListChecks size={15} style={{ verticalAlign: 'text-bottom', marginRight: '4px' }} /> Susun Draf
                  Praktikum (Banyak Alat) →
                </Link>
              </div>
            </>
          ) : (
            <div className="notice">Barang ini belum dapat dipinjam.</div>
          )}
        </aside>
      </div>
      <section className="card section">
        <h2>Riwayat pemeliharaan</h2>
        {maintenance?.length ? (
          maintenance.map((m) => (
            <div className="list-row" key={m.id}>
              <span>
                {m.maintenance_type} <small>{m.action_description}</small>
              </span>
              <span>{m.maintenance_date}</span>
              <Badge status={m.condition_after} />
            </div>
          ))
        ) : (
          <Empty text="Belum ada pemeliharaan tercatat." subtext="Alat belum pernah menjalani perbaikan atau kalibrasi." />
        )}
      </section>
    </>
  );
}

export async function LabBookingPage({
  user,
  params,
}: {
  user: Row;
  params: Record<string, string | undefined>;
}) {
  const client = await db();
  const labs = await rows('laboratories');
  const { data: schedules } = await client
    .from('schedules')
    .select('*, laboratories(id, name, type, laboratory_code, responsible_user_id), profiles(name, role)')
    .order('start_datetime', { ascending: false })
    .limit(30);
  const isAdmin = canDeleteHistory(user);
  const activeLabs = labs.filter((l) => l.laboratory_code !== 'SRV' && l.status !== 'inactive');

  return (
    <>
      <PageTitle
        eyebrow="PEMINJAMAN RUANGAN"
        title="Pinjam Ruang Laboratorium"
        description="Ajukan jadwal penggunaan ruang laboratorium, konfirmasi selesai setelah praktikum berakhir, atau cek jadwal kelas."
        action={
          <div className="actions">
            <Link className="button" href="/app/returns?type=labs">
              <CheckCircle2 size={17} /> Penyelesaian Ruang Lab
            </Link>
            <Link className="button" href="/app/school-map">
              <MapPin size={17} /> Cek Denah Sekolah
            </Link>
          </div>
        }
      />
      <div className="detail-grid">
        <div className="card">
          <h2>Formulir Peminjaman Ruang Lab</h2>
          <p>Pilih ruang laboratorium, kelas peminjam, guru mata pelajaran, dan waktu pelaksanaan praktikum.</p>
          <DataForm
            kind="book_lab"
            submit="Ajukan Pinjam Ruang Lab"
            fields={[
              {
                name: 'laboratory_id',
                label: 'Ruang Laboratorium',
                required: true,
                value: activeLabs.some((l) => l.id === params.lab) ? params.lab : activeLabs[0]?.id || '',
                options: activeLabs.map((l) => ({
                  value: l.id,
                  label: `${l.name} (${l.laboratory_code}) · Kapasitas ${l.capacity || 40} orang`,
                })),
              },
              {
                name: 'class_name',
                label: 'Kelas / Kelompok Peminjam',
                required: true,
                value: user.role === 'siswa' ? user.class_name || '' : '',
                hint: 'Contoh: XI - 2 atau XII MIPA 1',
              },
              { name: 'activity_name', label: 'Judul Kegiatan / Praktikum', required: true },
              { name: 'subject_name', label: 'Mata Pelajaran', required: false },
              {
                name: 'teacher_name',
                label: 'Nama Guru Mata Pelajaran',
                required: true,
                value: user.role === 'guru' ? user.name : '',
                hint: 'Nama guru pengampu mata pelajaran terkait',
              },
              { name: 'start_datetime', label: 'Waktu Mulai (WIB)', type: 'datetime-local', required: true },
              { name: 'end_datetime', label: 'Waktu Selesai (WIB)', type: 'datetime-local', required: true },
              { name: 'description', label: 'Catatan Tambahan', type: 'textarea', required: false },
            ]}
          />
        </div>
        <aside className="card">
          <div className="section-heading">
            <h2>Daftar Peminjaman Ruang Lab</h2>
            <Link className="text-link" href="/app/schedules">
              Lihat Kalender
            </Link>
          </div>
          {!schedules || schedules.length === 0 ? (
            <Empty
              text="Belum ada pengajuan pemakaian ruang lab."
              subtext="Isi formulir di samping untuk mengajukan penggunaan ruang laboratorium."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(schedules as Row[])
                .filter((s) => s.laboratories?.laboratory_code !== 'SRV')
                .map((s) => {
                  const isOwner = s.user_id === user.id;
                  const canManageThisLab = canManageLab(user as any, s.laboratories);
                  const canVerify = canManageThisLab && s.status === 'Pending' && (user.role === 'admin' || !isOwner);
                  const canCancelOwn = isOwner && s.status === 'Pending';
                  const canComplete = (isOwner || canManageThisLab) && s.status === 'scheduled';
                  return (
                    <div
                      key={s.id}
                      style={{
                        padding: '12px',
                        borderRadius: '12px',
                        border: s.status === 'Pending' ? '1px solid #fdba74' : '1px solid #e4e4e7',
                        background: s.status === 'Pending' ? '#fff7ed' : '#fafafa',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <strong>{s.laboratories?.name || 'Laboratorium'}</strong>
                        <Badge
                          status={
                            s.status === 'scheduled'
                              ? 'Approved'
                              : s.status === 'completed'
                                ? 'Completed'
                                : s.status === 'Pending'
                                  ? 'Pending'
                                  : s.status === 'cancelled'
                                    ? 'Dibatalkan'
                                    : 'Rejected'
                          }
                        />
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>
                        {s.activity_name} · Kelas {s.class_name || '—'}
                      </div>
                      <small style={{ display: 'block', color: '#52525b', marginTop: '2px' }}>
                        Guru Mapel: <strong>{s.teacher_name || '—'}</strong> · Pemohon: {s.profiles?.name || 'Pengguna'}
                      </small>
                      <small style={{ display: 'block', color: '#52525b', marginTop: '2px' }}>
                        {dateTime(s.start_datetime)} –{' '}
                        {dateTime(s.end_datetime).split(', ')[1] || dateTime(s.end_datetime)} WIB
                      </small>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                        {canVerify && (
                          <>
                            <DataForm
                              kind="lab_schedule_status"
                              id={s.id}
                              submit="Setujui"
                              fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'scheduled' }]}
                            />
                            <DataForm
                              kind="lab_schedule_status"
                              id={s.id}
                              submit="Tolak"
                              fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'Rejected' }]}
                            />
                          </>
                        )}
                        {canCancelOwn && (
                          <DataForm
                            kind="lab_schedule_status"
                            id={s.id}
                            submit="Batalkan Pengajuan"
                            fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'cancelled' }]}
                          />
                        )}
                        {canComplete && (
                          <DataForm
                            kind="lab_schedule_status"
                            id={s.id}
                            submit="Konfirmasi Selesai"
                            fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'completed' }]}
                          />
                        )}
                        {canManageThisLab && s.status === 'scheduled' && (
                          <DataForm
                            kind="lab_schedule_status"
                            id={s.id}
                            submit="Batalkan"
                            fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'cancelled' }]}
                          />
                        )}
                        {isAdmin && <DataForm kind="delete_lab_schedule" id={s.id} submit="Hapus" fields={[]} />}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

export async function MapView({ selected, edit = false }: { selected?: string; edit?: boolean }) {
  const ready = configured();
  const labs = ready ? await rows('laboratories') : originalLabs;
  const maps = ready ? await rows('school_maps') : [];
  const inv = ready ? await rows('inventory') : [];
  const counts: Record<string, { items: number; available: number; borrowed: number; unavailable: number }> = {};
  for (const i of inv) {
    const c = (counts[i.laboratory_id] ||= { items: 0, available: 0, borrowed: 0, unavailable: 0 });
    c.items++;
    c.available += Number(i.available_stock || 0);
    c.borrowed += Math.max(
      0,
      Number(i.total_stock || 0) - Number(i.available_stock || 0) - Number(i.unavailable_stock || 0)
    );
    c.unavailable += Number(i.unavailable_stock || 0);
  }
  let loanTracks: MapLoanTrack[] = [];
  let scheduleTracks: MapScheduleTrack[] = [];

  if (ready) {
    const client = await db();
    const { data: rawLoans } = await client
      .from('borrowings')
      .select(
        'id, borrowing_code, status, purpose, borrowing_date, expected_return_date, actual_return_date, profiles!borrowings_user_id_fkey(name, class_name), borrowing_details(id, quantity, inventory(name, inventory_code, image, laboratory_id, laboratories(laboratory_code, name)))'
      )
      .in('status', ['Pending', 'Approved', 'Ready for Pickup', 'Borrowed', 'Return Requested'])
      .order('created_at', { ascending: false })
      .limit(30);

    if (rawLoans) {
      for (const b of rawLoans as Row[]) {
        const details = Array.isArray(b.borrowing_details) ? b.borrowing_details : [];
        const targetRoom = b.profiles?.class_name || b.purpose || 'Ruang Kelas';
        for (let idx = 0; idx < details.length; idx++) {
          const det = details[idx];
          const invItem = det?.inventory;
          if (!invItem || invItem.laboratories?.laboratory_code === 'SRV') continue;
          loanTracks.push({
            id: `${b.id}-${det.id || idx}`,
            code: b.borrowing_code,
            status: overdue(b) ? 'Overdue' : b.status,
            itemName: invItem.name,
            itemCode: invItem.inventory_code,
            itemImage: invItem.image || `/api/inventory-photo/${invItem.inventory_code}`,
            quantity: det.quantity || 1,
            fromLabCode: invItem.laboratories?.laboratory_code || '',
            fromLabName: invItem.laboratories?.name || 'Laboratorium',
            targetRoom,
            borrowerName: b.profiles?.name || 'Siswa/Guru',
            purpose: b.purpose,
            returnAt: dateTime(b.expected_return_date),
          });
        }
      }
    }

    const { data: rawSched } = await client
      .from('schedules')
      .select(
        'id, activity_name, subject_name, teacher_name, class_name, start_datetime, end_datetime, status, laboratories(id, laboratory_code, name), profiles(name)'
      )
      .not('status', 'in', '("cancelled","Rejected","completed")')
      .order('start_datetime', { ascending: false })
      .limit(30);

    if (rawSched) {
      const now = Date.now();
      const todayKey = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
      for (const s of rawSched as Row[]) {
        if (s.laboratories?.laboratory_code === 'SRV') continue;
        const startMs = Date.parse(s.start_datetime);
        const endMs = Date.parse(s.end_datetime);
        const schedDayKey = new Date(startMs + 7 * 3600000).toISOString().slice(0, 10);
        let liveState: 'pending' | 'ongoing' | 'upcoming' | 'completed';
        if (s.status === 'Pending') {
          liveState = 'pending';
        } else if (s.status === 'completed') {
          liveState = 'completed';
        } else if (now >= startMs && now <= endMs) {
          liveState = 'ongoing';
        } else if (now < startMs || schedDayKey === todayKey) {
          liveState = now < startMs ? 'upcoming' : 'ongoing';
        } else {
          liveState = 'completed';
        }
        if (liveState === 'completed') continue;
        scheduleTracks.push({
          id: s.id,
          labId: s.laboratories?.id || '',
          labCode: s.laboratories?.laboratory_code || '',
          labName: s.laboratories?.name || 'Laboratorium',
          className: s.class_name || 'Kelas Praktikum',
          teacherName: s.teacher_name || s.profiles?.name || 'Pengampu',
          subjectName: s.subject_name || s.activity_name,
          timeRange: `${dateTime(s.start_datetime)} – ${dateTime(s.end_datetime).split(', ')[1] || dateTime(s.end_datetime)}`,
          liveState,
        });
      }
    }
  }

  return (
    <>
      <PageTitle
        title={edit ? 'Pengaturan posisi denah' : 'Denah Sekolah'}
        description="Lihat ketersediaan ruang laboratorium, jadwal penggunaan, dan lokasi alat yang sedang dipinjam."
      />
      {!ready && (
        <div className="notice">
          Menampilkan denah ruangan laboratorium. Data pemakaian ruangan dan alat akan muncul setelah database terhubung.
        </div>
      )}
      <SchoolMap
        labs={labs as any}
        image={maps.find((m) => m.is_active)?.file_path}
        selected={selected}
        edit={edit}
        counts={counts}
        loanTracks={loanTracks}
        scheduleTracks={scheduleTracks}
      />
    </>
  );
}

export async function Dashboard({ user }: { user: Row }) {
  const allInv = await rows('inventory');
  const allLoans = await rows('borrowings');
  const allLabs = await rows('laboratories');
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const labById = new Map<string, Row>(labs.map((l) => [String(l.id), l]));
  const validLabIds = new Set(labs.map((l) => l.id));
  const inv = allInv.filter((i) => validLabIds.has(i.laboratory_id) && i.status !== 'inactive');

  const manager = isLabManager(user as any);
  const isAdmin = canDeleteHistory(user);
  const scopedLoans = manager
    ? isAdmin
      ? allLoans
      : allLoans.filter((b) => canManageLab(user as any, labById.get(String(b.laboratory_id)) as any))
    : allLoans.filter((b) => b.user_id === user.id);

  const totalUnit = inv.reduce((a, i) => a + Number(i.total_stock || 0), 0);
  const availableUnit = inv.reduce((a, i) => a + Number(i.available_stock || 0), 0);
  const perLabAvailable: Array<{ id: string; name: string; availableCount: number; totalCount: number }> = labs.map(
    (l) => ({
      id: String(l.id),
      name: String(l.name),
      availableCount: inv
        .filter((i) => i.laboratory_id === l.id)
        .reduce((a, i) => a + Number(i.available_stock || 0), 0),
      totalCount: inv
        .filter((i) => i.laboratory_id === l.id)
        .reduce((a, i) => a + Number(i.total_stock || 0), 0),
    })
  );
  const maxLabStock = Math.max(1, ...perLabAvailable.map((l) => l.totalCount));

  const stats = manager
    ? [
        ['Total unit alat', totalUnit, Package],
        ['Unit tersedia', availableUnit, CheckCircle2],
        ['Menunggu persetujuan', scopedLoans.filter((b) => b.status === 'Pending').length, Clock3],
        ['Peminjaman terlambat', scopedLoans.filter(overdue).length, ClipboardCheck],
      ]
    : [
        ['Peminjaman saya', scopedLoans.length, Package],
        ['Peminjaman aktif', scopedLoans.filter((b) => ['Borrowed', 'Return Requested'].includes(b.status)).length, ClipboardCheck],
        ['Menunggu persetujuan', scopedLoans.filter((b) => b.status === 'Pending').length, Clock3],
        ['Selesai', scopedLoans.filter((b) => b.status === 'Completed').length, CheckCircle2],
      ];

  const recentLoans = [...scopedLoans]
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .slice(0, 5);

  return (
    <>
      <PageTitle
        title={`Halo, ${user.name.split(' ')[0]}.`}
        description={
          manager
            ? 'Ringkasan ketersediaan alat, ruang laboratorium, dan aktivitas peminjaman pada lab wewenang Anda.'
            : 'Ringkasan ketersediaan alat, ruang laboratorium, dan riwayat peminjaman Anda.'
        }
        action={
          <div className="actions">
            <Link className="button" href="/app/book-lab">
              <DoorOpen size={17} /> Pinjam Ruang Lab
            </Link>
            <Link className="button primary" href="/app/inventory">
              <Plus size={18} /> {manager ? 'Kelola inventaris' : 'Pinjam Alat'}
            </Link>
          </div>
        }
      />
      <div className="dashboard-banner">
        <div>
          <span className="eyebrow">BORROW BETTER. LEARN SMARTER.</span>
          <h2>
            Praktikum hebat dimulai <br />
            dari persiapan yang tepat.
          </h2>
          <p>Ajukan peminjaman ruang laboratorium atau alat praktikum dan pantau ketersediaannya pada denah sekolah.</p>
          <Link className="button" href="/app/school-map">
            Lihat Denah Sekolah
          </Link>
        </div>
        <FlaskConical size={140} strokeWidth={1} />
      </div>
      <div className="stats">
        {stats.map(([label, value, Icon]) => {
          const I = Icon as typeof Package;
          return (
            <div key={String(label)} className="stat card">
              <span className="stat-label">
                {String(label)} <I size={21} />
              </span>
              <strong>{String(value)}</strong>
              <small>Berdasarkan data terkini</small>
            </div>
          );
        })}
      </div>
      <div className="grid dashboard-grid">
        <section className="card">
          <div className="section-heading">
            <h2>{manager ? 'Peminjaman alat terbaru' : 'Peminjaman saya terbaru'}</h2>
            <Link className="text-link" href={manager ? '/app/borrowings' : '/app/returns'}>
              Lihat semua
            </Link>
          </div>
          <LoanTable loans={recentLoans} canDelete={isAdmin} mode={manager ? 'history' : 'returns'} />
        </section>
        <section className="card">
          <h2>Stok alat per laboratorium</h2>
          <p>Jumlah unit yang tersedia untuk dipinjam</p>
          {perLabAvailable.map((l) => (
            <div className="bar-row" key={l.id}>
              <div>
                <span>{l.name}</span>
                <strong>
                  {l.availableCount} <small style={{ fontWeight: 500, color: '#71717a' }}>/ {l.totalCount}</small>
                </strong>
              </div>
              <div className="bar">
                <span style={{ width: (l.availableCount / maxLabStock) * 100 + '%' }} />
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export function LoanTable({
  loans,
  canDelete = false,
  mode = 'history',
}: {
  loans: Row[];
  canDelete?: boolean;
  mode?: WorkflowMode;
}) {
  return loans.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID peminjaman</th>
            <th>Jadwal kembali (WIB)</th>
            <th>Status</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {loans.map((b) => {
            const targetMode: WorkflowMode =
              mode === 'returns' && ['Borrowed', 'Return Requested', 'Returned'].includes(b.status)
                ? 'returns'
                : ['Pending', 'Approved', 'Ready for Pickup'].includes(b.status) && mode !== 'history'
                  ? 'verification'
                  : mode;
            const actionLabel =
              targetMode === 'returns'
                ? 'Proses pengembalian'
                : b.status === 'Ready for Pickup'
                  ? 'Tandai diambil'
                  : targetMode === 'verification'
                    ? 'Verifikasi'
                    : 'Lihat detail';
            return (
              <tr key={b.id}>
                <td>
                  <strong>{b.borrowing_code}</strong>
                  <small>{b.purpose}</small>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{dateTime(b.expected_return_date)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <Badge status={overdue(b) ? 'Overdue' : b.status} />
                </td>
                <td className="action-cell">
                  <div className="action-cell-inner">
                    <Link className="text-link" href={`/app/borrowings/${b.id}?mode=${targetMode}`}>
                      {actionLabel}
                    </Link>
                    {canDelete && <DataForm kind="delete_borrowing" id={b.id} submit="Hapus" fields={[]} />}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty text="Belum ada peminjaman alat tercatat." subtext="Ajukan peminjaman alat melalui menu Pinjam Alat." />
  );
}

export async function Borrowings({
  returns = false,
  params,
  user,
}: {
  returns?: boolean;
  params: Record<string, string | undefined>;
  user?: Row | null;
}) {
  const client = await db();
  const manager = isLabManager(user as any);
  const isAdmin = canDeleteHistory(user);
  const allLabs = await rows('laboratories');
  const labById = new Map<string, Row>(allLabs.map((l) => [String(l.id), l]));

  // MENU: PENGEMBALIAN & PENYELESAIAN (/app/returns)
  if (returns && user) {
    const resourceType = params.type === 'labs' ? 'labs' : 'tools';
    const showDualTabs = manager;
    const activeTab = params.tab === 'records' ? 'records' : 'my';
    const { data: detailedLoans } = await client
      .from('borrowings')
      .select(
        '*, profiles!borrowings_user_id_fkey(name, role, class_name), borrowing_details(*, inventory(name, inventory_code, storage_location, laboratories(name, laboratory_code))), returns(*)'
      )
      .in('status', ['Pending', 'Approved', 'Ready for Pickup', 'Borrowed', 'Return Requested', 'Returned', 'Completed'])
      .order('borrowing_date', { ascending: false });

    const allToolLoans = (detailedLoans || []) as Row[];
    const returnableToolLoans = allToolLoans.filter((b) => {
      if (!['Borrowed', 'Return Requested', 'Returned', 'Completed'].includes(b.status)) return false;
      const lab = labById.get(String(b.laboratory_id));
      return canManageLab(user as any, lab as any);
    });
    const myToolLoans = allToolLoans.filter((b) => b.user_id === user.id);

    const { data: rawLabSchedules } = await client
      .from('schedules')
      .select('*, laboratories(id, name, type, laboratory_code, responsible_user_id), profiles(name, role)')
      .in('status', ['Pending', 'scheduled', 'completed'])
      .order('start_datetime', { ascending: false })
      .limit(50);

    const allLabSchedules = ((rawLabSchedules || []) as Row[]).filter(
      (s) => s.laboratories?.laboratory_code !== 'SRV'
    );
    const visibleLabSchedules = manager
      ? allLabSchedules.filter((s) => s.user_id === user.id || canManageLab(user as any, s.laboratories))
      : allLabSchedules.filter((s) => s.user_id === user.id);

    const filterBySearch = (list: Row[]) =>
      list.filter((b) => {
        if (params.status && (params.status === 'Overdue' ? !overdue(b) : b.status !== params.status)) return false;
        if (params.q) {
          const text = JSON.stringify(b).toLowerCase();
          if (!text.includes(params.q.toLowerCase())) return false;
        }
        return true;
      });

    const filteredMyLoans = filterBySearch(myToolLoans);
    const filteredAllLoans = filterBySearch(returnableToolLoans);

    return (
      <>
        <PageTitle
          eyebrow="SIKLUS PENGEMBALIAN & PENYELESAIAN"
          title="Pengembalian & Penyelesaian"
          description="Kembalikan alat praktikum beserta foto bukti kondisi atau konfirmasi selesai setelah pemakaian ruang laboratorium berakhir."
        />
        <div className="actions section" style={{ marginTop: 0, marginBottom: '16px', flexWrap: 'wrap' }}>
          <Link className={'button ' + (resourceType === 'tools' ? 'primary' : '')} href="?type=tools">
            <Package size={16} /> Pengembalian Alat
          </Link>
          <Link className={'button ' + (resourceType === 'labs' ? 'primary' : '')} href="?type=labs">
            <DoorOpen size={16} /> Penyelesaian Ruang Lab ({visibleLabSchedules.length})
          </Link>
        </div>
        {resourceType === 'labs' ? (
          <div className="card">
            <h2 style={{ marginBottom: '12px' }}>Konfirmasi Penyelesaian Pemakaian Ruang Lab</h2>
            <p style={{ fontSize: '13px', color: '#52525b', marginBottom: '16px' }}>
              Tekan tombol <strong>Konfirmasi Selesai</strong> setelah kegiatan praktikum di ruang laboratorium selesai agar jadwal ruang tercatat tuntas.
            </p>
            {visibleLabSchedules.length === 0 ? (
              <Empty
                text="Belum ada jadwal pemakaian ruang lab."
                subtext="Ajukan pemakaian ruangan melalui menu Pinjam Ruang Lab."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {visibleLabSchedules.map((s) => {
                  const isOwner = s.user_id === user.id;
                  const canComplete = (isOwner || canManageLab(user as any, s.laboratories)) && s.status === 'scheduled';
                  const canCancel = isOwner && s.status === 'Pending';
                  return (
                    <div
                      key={s.id}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        border: s.status === 'scheduled' ? '1px solid #93c5fd' : '1px solid #e4e4e7',
                        background: s.status === 'scheduled' ? '#eff6ff' : '#fafafa',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '4px',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <strong>{s.laboratories?.name || 'Laboratorium'}</strong>
                        <Badge
                          status={
                            s.status === 'scheduled' ? 'Approved' : s.status === 'completed' ? 'Completed' : 'Pending'
                          }
                        />
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>
                        {s.activity_name} · Kelas {s.class_name || '—'}
                      </div>
                      <small style={{ display: 'block', color: '#52525b', marginTop: '2px' }}>
                        Guru Mapel: <strong>{s.teacher_name || '—'}</strong> · Pemohon: {s.profiles?.name || 'Pengguna'}
                      </small>
                      <small style={{ display: 'block', color: '#52525b', marginTop: '2px' }}>
                        Jadwal: {dateTime(s.start_datetime)} –{' '}
                        {dateTime(s.end_datetime).split(', ')[1] || dateTime(s.end_datetime)} WIB
                      </small>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                        {canComplete && (
                          <DataForm
                            kind="lab_schedule_status"
                            id={s.id}
                            submit="Konfirmasi Selesai"
                            fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'completed' }]}
                          />
                        )}
                        {canCancel && (
                          <DataForm
                            kind="lab_schedule_status"
                            id={s.id}
                            submit="Batalkan Pengajuan"
                            fields={[{ name: 'status', label: 'Status', type: 'hidden', value: 'cancelled' }]}
                          />
                        )}
                        {s.status === 'completed' && (
                          <span style={{ fontSize: '13px', color: '#15803d', fontWeight: 600 }}>
                            ✓ Pemakaian ruang lab telah dikonfirmasi selesai
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {showDualTabs && (
              <div className="actions section" style={{ marginTop: 0, marginBottom: '20px', flexWrap: 'wrap' }}>
                <Link className={'button ' + (activeTab === 'my' ? 'primary' : '')} href="?type=tools&tab=my">
                  <CheckCircle2 size={16} /> Pengembalian Alat Saya ({myToolLoans.length})
                </Link>
                <Link
                  className={'button ' + (activeTab === 'records' ? 'primary' : '')}
                  href="?type=tools&tab=records"
                >
                  <ClipboardCheck size={16} /> Verifikasi Pengembalian Masuk ({returnableToolLoans.length})
                </Link>
              </div>
            )}
            <form className="filters">
              <input type="hidden" name="type" value="tools" />
              {showDualTabs && <input type="hidden" name="tab" value={activeTab} />}
              <input
                name="q"
                aria-label="Cari pengembalian"
                placeholder="Cari ID, nama alat, atau tujuan…"
                defaultValue={params.q}
              />
              <select name="status" aria-label="Status" defaultValue={params.status}>
                <option value="">Semua status</option>
                {[
                  'Pending',
                  'Approved',
                  'Ready for Pickup',
                  'Borrowed',
                  'Return Requested',
                  'Returned',
                  'Completed',
                  'Overdue',
                ].map((k) => (
                  <option key={k} value={k}>
                    {labels[k] || k}
                  </option>
                ))}
              </select>
              <button className="button primary">Terapkan</button>
            </form>
            {!showDualTabs || activeTab === 'my' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {filteredMyLoans.length === 0 ? (
                  <div className="card">
                    <Empty
                      text="Tidak ada peminjaman alat yang tercatat."
                      subtext="Ajukan peminjaman alat melalui menu Pinjam Alat."
                    />
                  </div>
                ) : (
                  filteredMyLoans.map((b) => {
                    const items = b.borrowing_details || [];
                    const canCheckReturn = b.status === 'Borrowed';
                    const returnInfo = b.returns?.[0];
                    const detailMode = ['Pending', 'Approved', 'Ready for Pickup'].includes(b.status)
                      ? 'verification'
                      : 'returns';
                    return (
                      <div className="card" key={b.id}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '12px',
                            flexWrap: 'wrap',
                            marginBottom: '12px',
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: '16px' }}>{b.borrowing_code}</strong>
                              <Badge status={overdue(b) ? 'Overdue' : b.status} />
                            </div>
                            <small style={{ display: 'block', color: '#52525b', marginTop: '4px' }}>
                              Tujuan: {b.purpose} {b.subject_name ? `· Mapel: ${b.subject_name}` : ''}
                            </small>
                          </div>
                          <Link className="text-link" href={`/app/borrowings/${b.id}?mode=${detailMode}`}>
                            {b.status === 'Ready for Pickup' ? 'Ambil alat & lacak →' : 'Detail & lacak →'}
                          </Link>
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            marginBottom: '14px',
                            fontSize: '13px',
                          }}
                        >
                          <div>
                            <span style={{ color: '#64748b', display: 'block' }}>Mulai Pinjam</span>
                            <strong>{dateTime(b.borrowing_date)} WIB</strong>
                          </div>
                          <div>
                            <span style={{ color: '#64748b', display: 'block' }}>Batas Kembali</span>
                            <strong style={{ color: overdue(b) ? '#dc2626' : undefined }}>
                              {dateTime(b.expected_return_date)} WIB
                            </strong>
                          </div>
                          {b.actual_return_date && (
                            <div>
                              <span style={{ color: '#64748b', display: 'block' }}>Waktu Dikembalikan</span>
                              <strong>{dateTime(b.actual_return_date)} WIB</strong>
                            </div>
                          )}
                        </div>
                        <div style={{ marginBottom: canCheckReturn ? '16px' : 0 }}>
                          <strong style={{ fontSize: '13px', display: 'block', marginBottom: '8px' }}>
                            Barang yang Dipinjam ({items.length} item):
                          </strong>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {items.map((d: Row) => (
                              <div
                                key={d.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '8px 12px',
                                  borderRadius: '8px',
                                  border: '1px solid #e4e4e7',
                                  background: '#ffffff',
                                  fontSize: '13px',
                                  gap: '8px',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <div>
                                  <strong>{d.inventory?.name || 'Alat Praktikum'}</strong>{' '}
                                  <span style={{ color: '#71717a' }}>({d.inventory?.inventory_code})</span>
                                  <small style={{ display: 'block', color: '#52525b' }}>
                                    Asal: {d.inventory?.laboratories?.name || 'Laboratorium'}
                                  </small>
                                </div>
                                <span className="badge blue">{d.quantity} unit</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        {canCheckReturn ? (
                          <div style={{ paddingTop: '14px', borderTop: '1px solid #e4e4e7' }}>
                            <h3 style={{ fontSize: '14px', marginBottom: '10px' }}>Checklist Pengembalian Alat</h3>
                            <DataForm
                              kind="transition"
                              submit="Simpan Status Pengembalian"
                              after="/app/returns"
                              fields={[
                                { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: b.id },
                                { name: 'status', label: 'Status', type: 'hidden', value: 'Return Requested' },
                                {
                                  name: 'checklist_confirm',
                                  label: 'Status Pengembalian Barang',
                                  required: true,
                                  options: [
                                    {
                                      value: 'Sudah Kembali',
                                      label: `☑ Sudah kembali (Semua ${items.length} item lengkap)`,
                                    },
                                  ],
                                  value: 'Sudah Kembali',
                                },
                                {
                                  name: 'condition',
                                  label: 'Kondisi Alat (Rusak / Tidak)',
                                  required: true,
                                  options: [
                                    { value: 'Baik', label: 'Tidak Rusak (Kondisi Baik)' },
                                    {
                                      value: 'Rusak Ringan',
                                      label: 'Rusak Ringan (Otomatis tercatat di Laporan Kerusakan)',
                                    },
                                    {
                                      value: 'Rusak Berat',
                                      label: 'Rusak Berat (Otomatis tercatat di Laporan Kerusakan)',
                                    },
                                    {
                                      value: 'Hilang',
                                      label: 'Hilang / Kurang Unit (Otomatis tercatat di Laporan Kerusakan)',
                                    },
                                  ],
                                  value: 'Baik',
                                  hint: 'Jika alat rusak/hilang, laporan kerusakan akan otomatis dibuat tanpa perlu mengisi ulang.',
                                },
                                {
                                  name: 'evidence_image',
                                  label: 'Bukti Foto Kondisi Alat (Kamera / Upload)',
                                  type: 'image',
                                  bucket: 'returns',
                                  multiple: true,
                                  required: true,
                                },
                                {
                                  name: 'return_location',
                                  label: 'Dikembalikan di Mana (Lokasi)',
                                  required: true,
                                  value: items[0]?.inventory?.laboratories?.name || '',
                                  hint: 'Contoh: Meja Petugas Lab Fisika / Lemari Alat Labkom 1',
                                },
                                {
                                  name: 'receiver_name',
                                  label: 'Dikembalikan ke Siapa (Nama Petugas / Guru TIK)',
                                  required: true,
                                  hint: 'Nama petugas lab atau guru TIK yang menerima barang',
                                },
                                {
                                  name: 'note',
                                  label: 'Catatan / Kronologi Kerusakan',
                                  type: 'textarea',
                                  required: false,
                                  hint: 'Wajib diisi jika kondisi alat rusak atau hilang',
                                },
                              ]}
                            />
                          </div>
                        ) : (
                          <div className="notice" style={{ marginTop: '12px' }}>
                            {b.status === 'Pending' ? (
                              <span>Menunggu persetujuan penanggung jawab laboratorium.</span>
                            ) : b.status === 'Approved' ? (
                              <span>Pengajuan disetujui. Menunggu alat disiapkan di laboratorium.</span>
                            ) : b.status === 'Ready for Pickup' ? (
                              <span>
                                Alat sudah siap di laboratorium. Silakan ambil alat lalu klik{' '}
                                <Link className="text-link" href={`/app/borrowings/${b.id}?mode=verification`}>
                                  Ambil alat &amp; lacak
                                </Link>{' '}
                                untuk mengunggah bukti pengambilan mandiri.
                              </span>
                            ) : b.status === 'Return Requested' ? (
                              <span>
                                ☑ Checklist &amp; bukti foto pengembalian sudah dikirim. Menunggu verifikasi penerimaan dari
                                penanggung jawab lab.
                              </span>
                            ) : (
                              <span>
                                ☑ Status: <strong>{labels[b.status] || b.status}</strong>
                                {returnInfo?.notes ? ` · Catatan: ${returnInfo.notes}` : ''}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="card">
                <h2 style={{ marginBottom: '12px' }}>Data &amp; Verifikasi Pengembalian Alat</h2>
                {filteredAllLoans.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Kode &amp; Peminjam</th>
                          <th>Barang Dipinjam</th>
                          <th>Mulai Pinjam &amp; Batas Kembali</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAllLoans.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>{b.borrowing_code}</strong>
                              <small>
                                {b.profiles?.name || 'Peminjam'}{' '}
                                {b.profiles?.class_name ? `(${b.profiles.class_name})` : ''}
                              </small>
                            </td>
                            <td>
                              {(b.borrowing_details || []).map((d: Row) => (
                                <div key={d.id} style={{ fontSize: '13px' }}>
                                  {d.inventory?.name} <strong>({d.quantity} unit)</strong>
                                </div>
                              ))}
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <small style={{ display: 'block' }}>Mulai: {dateTime(b.borrowing_date)}</small>
                              <small style={{ display: 'block' }}>Batas: {dateTime(b.expected_return_date)}</small>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <Badge status={overdue(b) ? 'Overdue' : b.status} />
                            </td>
                            <td className="action-cell">
                              <div className="action-cell-inner">
                                <Link className="text-link" href={`/app/borrowings/${b.id}?mode=returns`}>
                                  {['Borrowed', 'Return Requested', 'Returned'].includes(b.status)
                                    ? 'Verifikasi pengembalian'
                                    : 'Lihat detail'}
                                </Link>
                                {isAdmin && <DataForm kind="delete_borrowing" id={b.id} submit="Hapus" fields={[]} />}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty
                    text="Belum ada data pengembalian alat."
                    subtext="Data pengembalian dari peminjam akan tampil di tabel ini."
                  />
                )}
              </div>
            )}
          </>
        )}
      </>
    );
  }

  // MENU ARSIP: RIWAYAT PEMINJAMAN (Khusus Admin, Petugas Lab, dan Guru TIK)
  const historyType = params.type === 'labs' ? 'labs' : 'tools';
  let loans = await rows('borrowings');
  if (user && user.role !== 'admin') {
    loans = loans.filter((b) => canManageLab(user as any, labById.get(String(b.laboratory_id)) as any));
  }
  const pendingCount = loans.filter((b) => b.status === 'Pending').length;
  if (params.status) {
    loans = loans.filter((b) => (params.status === 'Overdue' ? overdue(b) : b.status === params.status));
  }
  if (params.q) {
    loans = loans.filter((b) => (b.borrowing_code + ' ' + b.purpose).toLowerCase().includes(params.q!.toLowerCase()));
  }

  const { data: allSchedules } = await client
    .from('schedules')
    .select('*, laboratories(id, name, type, laboratory_code, responsible_user_id), profiles(name, role)')
    .order('start_datetime', { ascending: false })
    .limit(100);

  const labHistory = ((allSchedules || []) as Row[]).filter((s) => {
    if (s.laboratories?.laboratory_code === 'SRV') return false;
    if (user && user.role !== 'admin' && !canManageLab(user as any, s.laboratories)) return false;
    if (params.q) {
      const text = JSON.stringify(s).toLowerCase();
      if (!text.includes(params.q.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <>
      <PageTitle
        eyebrow="ARSIP TRANSAKSI PENGELOLA"
        title="Riwayat Peminjaman"
        description="Log arsip peminjaman alat praktikum dan penggunaan ruang laboratorium."
        action={
          <div className="actions">
            <Link className="button" href="/app/queue">
              <ClipboardCheck size={17} /> Antrean Verifikasi ({pendingCount})
            </Link>
            <Link className="button primary" href="/app/inventory">
              <Plus size={18} /> Pinjam Alat Baru
            </Link>
          </div>
        }
      />
      <div className="actions section" style={{ marginTop: 0, marginBottom: '16px', flexWrap: 'wrap' }}>
        <Link className={'button ' + (historyType === 'tools' ? 'primary' : '')} href="?type=tools">
          <Package size={16} /> Riwayat Peminjaman Alat ({loans.length})
        </Link>
        <Link className={'button ' + (historyType === 'labs' ? 'primary' : '')} href="?type=labs">
          <DoorOpen size={16} /> Riwayat Peminjaman Ruang Lab ({labHistory.length})
        </Link>
      </div>
      {historyType === 'labs' ? (
        <div className="card">
          {labHistory.length === 0 ? (
            <Empty
              text="Belum ada riwayat peminjaman ruang laboratorium."
              subtext="Riwayat pemakaian ruang lab akan tampil di sini."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ruang Lab & Kegiatan</th>
                    <th>Kelas & Guru Mapel</th>
                    <th>Jadwal Penggunaan (WIB)</th>
                    <th>Status</th>
                    {isAdmin && <th>Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {labHistory.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.laboratories?.name || 'Laboratorium'}</strong>
                        <small>{s.activity_name}</small>
                      </td>
                      <td>
                        <strong>Kelas {s.class_name || '—'}</strong>
                        <small>
                          Guru: {s.teacher_name || '—'} · Pemohon: {s.profiles?.name || '—'}
                        </small>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <small style={{ display: 'block' }}>{dateTime(s.start_datetime)}</small>
                        <small style={{ display: 'block' }}>s/d {dateTime(s.end_datetime)}</small>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <Badge
                          status={
                            s.status === 'scheduled'
                              ? 'Approved'
                              : s.status === 'completed'
                                ? 'Completed'
                                : s.status === 'Pending'
                                  ? 'Pending'
                                  : s.status === 'cancelled'
                                    ? 'Dibatalkan'
                                    : 'Rejected'
                          }
                        />
                      </td>
                      {isAdmin && (
                        <td className="action-cell">
                          <div className="action-cell-inner">
                            <DataForm kind="delete_lab_schedule" id={s.id} submit="Hapus" fields={[]} />
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          <form className="filters">
            <input type="hidden" name="type" value="tools" />
            <input
              name="q"
              aria-label="Cari peminjaman"
              placeholder="Cari ID atau tujuan…"
              defaultValue={params.q}
            />
            <select name="status" aria-label="Status" defaultValue={params.status}>
              <option value="">Semua status</option>
              {Object.entries(labels)
                .filter(([k]) => !['active', 'inactive', 'repair'].includes(k))
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
            <button className="button primary">Terapkan</button>
          </form>
          <div className="card">
            <LoanTable
              loans={[...loans].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))}
              canDelete={isAdmin}
              mode="history"
            />
          </div>
        </>
      )}
    </>
  );
}

export async function Tracking({
  id,
  user,
  params = {},
}: {
  id: string;
  user: Row;
  params?: Record<string, string | undefined>;
}) {
  const manager = isLabManager(user as any);
  const mode: WorkflowMode =
    params.mode === 'verification' || params.mode === 'returns'
      ? params.mode
      : manager
        ? 'history'
        : 'returns';
  const backLink =
    mode === 'verification'
      ? { href: '/app/queue', label: 'Kembali ke Antrean Verifikasi' }
      : mode === 'returns'
        ? { href: '/app/returns', label: 'Kembali ke Pengembalian & Selesai' }
        : { href: '/app/borrowings', label: 'Kembali ke Riwayat Peminjaman' };

  const client = await db();
  const { createClient } = await import('@supabase/supabase-js');
  const reader =
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : client;

  const { data: b } = await reader
    .from('borrowings')
    .select(
      '*, profiles!borrowings_user_id_fkey(name, role, class_name), borrowing_details(*, inventory(*, laboratories(*)))'
    )
    .eq('id', id)
    .single();
  if (!b) return <Empty text="Peminjaman tidak ditemukan atau akses dibatasi." />;

  const logs =
    (await reader.from('borrowing_logs').select('*').eq('borrowing_id', id).order('created_at')).data || [];
  const returns = (await reader.from('returns').select('*').eq('borrowing_id', id)).data || [];

  const signedLogImages: Record<string, string[]> = {};
  for (const l of logs as Row[]) {
    const paths = parseEvidenceList(l.evidence_image);
    if (paths.length > 0) {
      const urls = await Promise.all(paths.map((p) => signedImage('returns', p)));
      signedLogImages[l.id] = urls.filter((u): u is string => Boolean(u));
    }
  }

  const borrowedLog = logs.find((l: Row) => l.status === 'Borrowed' && l.evidence_image);
  const rawPickupPaths = parseEvidenceList(b.pickup_evidence || borrowedLog?.evidence_image);
  const pickupImages = (await Promise.all(rawPickupPaths.map((p) => signedImage('returns', p)))).filter(
    (u): u is string => Boolean(u)
  );

  const returnLog = [...logs]
    .reverse()
    .find((l: Row) => ['Return Requested', 'Returned', 'Completed'].includes(l.status) && l.evidence_image);
  await Promise.all(
    returns.map(async (r: Row) => {
      const paths = parseEvidenceList(r.evidence_image || returnLog?.evidence_image);
      const signed = await Promise.all(paths.map((p) => signedImage('returns', p)));
      r.signed_images = signed.filter(Boolean);
      r.signed_image = r.signed_images[0] || null;
    })
  );

  const returnEvidenceImages: string[] =
    returns.length > 0
      ? returns.flatMap((r: Row) => (Array.isArray(r.signed_images) ? r.signed_images : []))
      : returnLog?.evidence_image
        ? (
            await Promise.all(parseEvidenceList(returnLog.evidence_image).map((p) => signedImage('returns', p)))
          ).filter((u): u is string => Boolean(u))
        : [];

  const allLabs = await rows('laboratories');
  const maps = await rows('school_maps');
  const allInv = await rows('inventory');
  const labById = new Map<string, Row>(allLabs.map((l) => [String(l.id), l]));
  const invById = new Map<string, Row>(allInv.map((i) => [String(i.id), i]));

  const enrichedDetails: Row[] = (b.borrowing_details || []).map((d: Row) => {
    const fallbackInv = invById.get(String(d.inventory_id));
    const inv = d.inventory || fallbackInv || null;
    const lab =
      inv?.laboratories || (inv?.laboratory_id ? labById.get(String(inv.laboratory_id)) : null) || null;
    return { ...d, inventory: inv ? { ...inv, laboratories: lab } : null };
  });

  const counts: Record<string, { items: number; available: number; borrowed: number; unavailable: number }> = {};
  for (const i of allInv) {
    const c = (counts[i.laboratory_id] ||= { items: 0, available: 0, borrowed: 0, unavailable: 0 });
    c.items++;
    c.available += Number(i.available_stock || 0);
    c.borrowed += Math.max(
      0,
      Number(i.total_stock || 0) - Number(i.available_stock || 0) - Number(i.unavailable_stock || 0)
    );
    c.unavailable += Number(i.unavailable_stock || 0);
  }

  const firstDet = enrichedDetails[0];
  const firstInv = firstDet?.inventory;
  const targetRoom = b.profiles?.class_name || b.purpose || 'Ruang Kelas';

  const currentLoanTracks: MapLoanTrack[] = ['Rejected', 'Cancelled'].includes(b.status)
    ? []
    : enrichedDetails
        .filter((d: Row) => d.inventory && d.inventory.laboratories?.laboratory_code !== 'SRV')
        .map((d: Row, idx: number) => ({
          id: `${b.id}-${d.id || idx}`,
          code: b.borrowing_code,
          status: overdue(b) ? 'Overdue' : b.status,
          itemName: d.inventory.name,
          itemCode: d.inventory.inventory_code,
          itemImage: d.inventory.image || `/api/inventory-photo/${d.inventory.inventory_code}`,
          quantity: d.quantity || 1,
          fromLabCode: d.inventory.laboratories?.laboratory_code || '',
          fromLabName: d.inventory.laboratories?.name || 'Laboratorium',
          targetRoom,
          borrowerName: b.profiles?.name || 'Siswa/Guru',
          purpose: b.purpose,
          returnAt: dateTime(b.expected_return_date),
        }));

  const { data: rawSched } = await reader
    .from('schedules')
    .select(
      'id, activity_name, subject_name, teacher_name, class_name, start_datetime, end_datetime, status, laboratories(id, laboratory_code, name), profiles(name)'
    )
    .in('status', ['Pending', 'scheduled'])
    .order('start_datetime', { ascending: false })
    .limit(30);

  const nowMs = Date.now();
  const activeScheduleTracks: MapScheduleTrack[] = ((rawSched || []) as Row[])
    .filter((s) => s.laboratories?.laboratory_code !== 'SRV')
    .map((s) => {
      const startMs = Date.parse(s.start_datetime);
      const endMs = Date.parse(s.end_datetime);
      const liveState: 'pending' | 'ongoing' | 'upcoming' | 'completed' =
        s.status === 'Pending' ? 'pending' : nowMs >= startMs && nowMs <= endMs ? 'ongoing' : 'upcoming';
      return {
        id: s.id,
        labId: s.laboratories?.id || '',
        labCode: s.laboratories?.laboratory_code || '',
        labName: s.laboratories?.name || 'Laboratorium',
        className: s.class_name || 'Kelas Praktikum',
        teacherName: s.teacher_name || s.profiles?.name || 'Pengampu',
        subjectName: s.subject_name || s.activity_name,
        timeRange: `${dateTime(s.start_datetime)} – ${dateTime(s.end_datetime).split(', ')[1] || dateTime(s.end_datetime)}`,
        liveState,
      };
    });

  const labObj = firstInv?.laboratories || labById.get(String(b.laboratory_id));
  const staff = canManageLab(user as any, labObj as any) && b.user_id !== user.id;
  const verifierOrStaff = canInspectReturn(user, labObj) && b.user_id !== user.id;
  const allowDelete = canDeleteHistory(user);
  const isBorrower = b.user_id === user.id;

  const next: Record<string, string> = {
    Pending: 'Approved',
    Approved: 'Ready for Pickup',
    'Ready for Pickup': 'Borrowed',
    'Return Requested': 'Returned',
    Returned: 'Completed',
  };
  const stages = ['Pending', 'Approved', 'Ready for Pickup', 'Borrowed', 'Return Requested', 'Returned', 'Completed'];
  const isVerificationStage = ['Pending', 'Approved', 'Ready for Pickup'].includes(b.status);
  const isReturnStage = ['Borrowed', 'Return Requested', 'Returned'].includes(b.status);
  const isClosed = ['Completed', 'Cancelled', 'Rejected'].includes(b.status);

  const renderBorrowerSelfPickup = () => (
    <>
      <div className="notice" style={{ marginBottom: '12px' }}>
        <small>
          Alat sudah siap di laboratorium. Silakan ambil alat dan unggah foto alat sebagai bukti pengambilan mandiri.
        </small>
      </div>
      <DataForm
        kind="transition"
        submit="Konfirmasi Sudah Diambil"
        after={`/app/borrowings/${id}?mode=returns`}
        fields={[
          { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
          { name: 'status', label: 'Status berikutnya', type: 'hidden', value: 'Borrowed' },
          {
            name: 'evidence_image',
            label: 'Bukti foto alat yang diambil',
            type: 'image',
            bucket: 'returns',
            multiple: true,
            required: true,
          },
          { name: 'note', label: 'Catatan pengambilan (opsional)', type: 'textarea', required: false },
        ]}
      />
    </>
  );

  return (
    <>
      <PageTitle
        eyebrow={
          mode === 'verification'
            ? 'ANTREAN VERIFIKASI'
            : mode === 'returns'
              ? 'PENGEMBALIAN & PENYELESAIAN'
              : 'ARSIP RIWAYAT PEMINJAMAN'
        }
        title="Detail Peminjaman"
        description={`${b.borrowing_code} · ${b.profiles?.name || 'Peminjam'} · ${b.profiles?.role || ''}`}
        action={
          <div className="actions">
            <Link className="button" href={backLink.href}>
              <ArrowLeft size={16} /> {backLink.label}
            </Link>
            {manager && <ExportButtons rows={logs} name={b.borrowing_code} />}
            {allowDelete && mode === 'history' && (
              <DataForm kind="delete_borrowing" id={b.id} submit="Hapus Riwayat" after="/app/borrowings" fields={[]} />
            )}
          </div>
        }
      />
      <div className="tracking-heading card">
        <Badge status={overdue(b) ? 'Overdue' : b.status} />
        <span>
          Batas kembali: <strong>{dateTime(b.expected_return_date)} WIB</strong>
        </span>
        <span>
          {overdue(b)
            ? 'Batas pengembalian telah lewat.'
            : `${Math.max(0, Math.ceil((Date.parse(b.expected_return_date) - Date.now()) / 86400000))} hari menuju batas kembali`}
        </span>
      </div>
      <div className="detail-grid">
        <div>
          <div className="card">
            <h2>Barang & informasi peminjaman</h2>
            {enrichedDetails.map((d: Row) => (
              <div className="loan-item" key={d.id}>
                {d.inventory?.image ? <img src={d.inventory.image} alt={d.inventory.name} /> : <Package size={40} />}
                <div>
                  <h3>{d.inventory?.name || 'Alat Praktikum'}</h3>
                  <small>
                    {d.inventory?.inventory_code || 'INV'} · {d.quantity} unit
                  </small>
                  <p>
                    {[d.inventory?.brand, d.inventory?.model, d.condition_before].filter(Boolean).join(' · ') || 'Baik'}
                  </p>
                  <p>
                    <MapPin size={15} /> {d.inventory?.laboratories?.name || 'Laboratorium Sekolah'}
                  </p>
                </div>
              </div>
            ))}
            <dl>
              {Object.entries({
                'Tujuan & Kelas Tujuan': b.purpose,
                'Mata pelajaran': b.subject_name,
                Pembimbing: b.supervisor_name,
                'Kelas Peminjam': b.profiles?.class_name,
                'Mulai pinjam': dateTime(b.borrowing_date),
                'Kembali aktual': b.actual_return_date ? dateTime(b.actual_return_date) : 'Belum dikembalikan',
                'Alasan penolakan': b.rejection_reason,
              }).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{String(v || '—')}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card section">
            <div className="section-heading" style={{ marginBottom: '12px' }}>
              <div>
                <h2>Lokasi di Denah Sekolah</h2>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#52525b' }}>
                  Asal: <strong>{labObj?.name || 'Laboratorium'}</strong> → Kelas Tujuan: <strong>{targetRoom}</strong>
                </p>
              </div>
              {firstInv?.laboratory_id && (
                <Link className="text-link" href={'/app/school-map?lab=' + firstInv.laboratory_id}>
                  Buka denah penuh →
                </Link>
              )}
            </div>
            <ScaledSchoolMap
              labs={allLabs as any}
              image={maps.find((m) => m.is_active)?.file_path}
              selected={firstInv?.laboratory_id}
              counts={counts}
              loanTracks={currentLoanTracks}
              scheduleTracks={activeScheduleTracks}
            />
          </div>
        </div>
        <aside>
          <div className="card">
            <h2>Tahapan peminjaman</h2>
            <ol className="timeline">
              {stages.map((s) => {
                const event = logs.find((l) => l.status === s);
                const eventImgs =
                  event && signedLogImages[event.id]?.length
                    ? signedLogImages[event.id]
                    : s === 'Borrowed' && pickupImages.length > 0
                      ? pickupImages
                      : s === 'Return Requested' && returnEvidenceImages.length > 0
                        ? returnEvidenceImages
                        : [];
                return (
                  <li key={s} className={event ? 'done' : ''}>
                    <span className="timeline-dot">
                      {event ? <CheckCircle2 size={17} /> : <Clock3 size={17} />}
                    </span>
                    <strong>{labels[s]}</strong>
                    <small>{event ? dateTime(event.created_at) + ' WIB' : 'Belum terjadi'}</small>
                    {event && <p>{event.activity_description}</p>}
                    {eventImgs.length > 0 && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: eventImgs.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                          gap: '6px',
                          marginTop: '8px',
                        }}
                      >
                        {eventImgs.map((imgUrl, idx) => (
                          <a
                            key={`${s}-ev-${idx}`}
                            href={imgUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Klik untuk membuka foto ukuran penuh"
                            style={{
                              display: 'block',
                              borderRadius: '8px',
                              overflow: 'hidden',
                              border: '1px solid #cbd5e1',
                            }}
                          >
                            <img
                              src={imgUrl}
                              alt={`Bukti ${labels[s]} #${idx + 1}`}
                              style={{ width: '100%', height: '110px', objectFit: 'cover', display: 'block' }}
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
              {logs
                .filter((l) => ['Rejected', 'Cancelled'].includes(l.status))
                .map((l) => (
                  <li className="done" key={l.id}>
                    <strong>{labels[l.status]}</strong>
                    <p>{l.activity_description}</p>
                    <small>{dateTime(l.created_at)}</small>
                  </li>
                ))}
            </ol>
          </div>
          <div className="card section">
            <div style={{ marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #e4e4e7' }}>
              <strong style={{ fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                Dokumentasi Bukti Foto
              </strong>
              {pickupImages.length > 0 ? (
                <div style={{ marginBottom: '12px' }}>
                  <small style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                    Bukti Foto Pengambilan ({pickupImages.length} foto):
                  </small>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: pickupImages.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                      gap: '8px',
                    }}
                  >
                    {pickupImages.map((imgUrl, idx) => (
                      <a
                        key={`pickup-card-${idx}`}
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'block', borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1' }}
                      >
                        <img
                          src={imgUrl}
                          alt={`Bukti pengambilan #${idx + 1}`}
                          style={{ width: '100%', height: '150px', objectFit: 'cover', display: 'block' }}
                        />
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <small style={{ display: 'block', color: '#64748b', marginBottom: '6px' }}>
                  • Foto bukti pengambilan: Belum ada foto terlampir.
                </small>
              )}
              {returnEvidenceImages.length > 0 ? (
                <div>
                  <small style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                    Bukti Foto Pengembalian ({returnEvidenceImages.length} foto):
                  </small>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: returnEvidenceImages.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                      gap: '8px',
                    }}
                  >
                    {returnEvidenceImages.map((imgUrl, idx) => (
                      <a
                        key={`return-card-${idx}`}
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'block', borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1' }}
                      >
                        <img
                          src={imgUrl}
                          alt={`Bukti pengembalian #${idx + 1}`}
                          style={{ width: '100%', height: '150px', objectFit: 'cover', display: 'block' }}
                        />
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <small style={{ display: 'block', color: '#64748b' }}>
                  • Foto bukti pengembalian: Belum ada foto terlampir.
                </small>
              )}
            </div>
            <h3>
              {mode === 'history'
                ? 'Status Arsip Transaksi'
                : mode === 'verification'
                  ? isBorrower && b.status === 'Ready for Pickup'
                    ? 'Konfirmasi Pengambilan Alat'
                    : 'Tindakan Verifikasi Awal'
                  : 'Tindakan Pengembalian & Pengambilan'}
            </h3>
            {mode === 'history' && (
              <>
                <div className="notice" style={{ marginBottom: '12px' }}>
                  <small>
                    Halaman <strong>Riwayat Peminjaman</strong> bersifat arsip (<em>read-only</em>). Persetujuan
                    pengajuan dilakukan melalui menu <strong>Antrean Verifikasi</strong>, sedangkan proses pengembalian
                    melalui menu <strong>Pengembalian & Selesai</strong>.
                  </small>
                </div>
                {isClosed ? (
                  <p>Transaksi telah ditutup.</p>
                ) : isVerificationStage ? (
                  <Link className="button primary" href={`/app/borrowings/${id}?mode=verification`}>
                    Buka Mode Verifikasi →
                  </Link>
                ) : (
                  isReturnStage && (
                    <Link className="button primary" href="/app/returns">
                      Buka Menu Pengembalian & Selesai →
                    </Link>
                  )
                )}
              </>
            )}
            {mode === 'verification' && (
              <>
                {isBorrower && b.status === 'Ready for Pickup' && renderBorrowerSelfPickup()}
                {staff && isVerificationStage && next[b.status] && (
                  <DataForm
                    kind="transition"
                    submit={b.status === 'Ready for Pickup' ? 'Konfirmasi Diambil (Petugas)' : labels[next[b.status]]}
                    after="/app/queue"
                    fields={[
                      { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                      { name: 'status', label: 'Status berikutnya', type: 'hidden', value: next[b.status] },
                      { name: 'note', label: 'Catatan petugas', type: 'textarea', required: false },
                    ]}
                  />
                )}
                {staff && b.status === 'Pending' && (
                  <details>
                    <summary>Tolak permintaan</summary>
                    <DataForm
                      kind="transition"
                      submit="Tolak dengan alasan"
                      after="/app/queue"
                      fields={[
                        { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                        { name: 'status', label: 'Keputusan', type: 'hidden', value: 'Rejected' },
                        { name: 'note', label: 'Alasan penolakan', type: 'textarea', required: true },
                      ]}
                    />
                  </details>
                )}
                {!isVerificationStage && (
                  <div className="notice">
                    <small>
                      Tahap verifikasi awal untuk transaksi ini telah selesai (Status:{' '}
                      <strong>{labels[b.status] || b.status}</strong>).
                    </small>
                  </div>
                )}
                {isVerificationStage && !staff && !(isBorrower && b.status === 'Ready for Pickup') && (
                  <div className="notice">
                    <small>
                      Status saat ini: <strong>{labels[b.status] || b.status}</strong>. Menunggu proses dari penanggung
                      jawab laboratorium.
                    </small>
                  </div>
                )}
              </>
            )}
            {mode === 'returns' && (
              <>
                {isBorrower && b.status === 'Pending' && (
                  <DataForm
                    kind="transition"
                    submit="Batalkan pengajuan"
                    after="/app/returns"
                    fields={[
                      { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                      { name: 'status', label: 'Tindakan', type: 'hidden', value: 'Cancelled' },
                    ]}
                  />
                )}
                {isBorrower && b.status === 'Ready for Pickup' && renderBorrowerSelfPickup()}
                {verifierOrStaff && b.status === 'Ready for Pickup' && (
                  <div style={{ marginBottom: '12px' }}>
                    <div className="notice" style={{ marginBottom: '12px' }}>
                      <small>
                        Status saat ini <strong>Siap diambil</strong>. Konfirmasi pengambilan terlebih dahulu agar
                        status berpindah ke <strong>Sedang dipinjam</strong> sebelum diproses pengembalian.
                      </small>
                    </div>
                    <DataForm
                      kind="transition"
                      submit="Konfirmasi Diambil (Petugas)"
                      after={`/app/borrowings/${id}?mode=returns`}
                      fields={[
                        { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                        { name: 'status', label: 'Status berikutnya', type: 'hidden', value: 'Borrowed' },
                        { name: 'note', label: 'Catatan pengambilan', type: 'textarea', required: false },
                      ]}
                    />
                  </div>
                )}
                {verifierOrStaff && b.status === 'Borrowed' && (
                  <div>
                    <div className="notice" style={{ marginBottom: '12px' }}>
                      <small>
                        <strong>Pengembalian Langsung di Lab:</strong> Jika peminjam menyerahkan alat secara langsung
                        kepada Anda, unggah bukti kondisi alat untuk menyelesaikan pengembalian.
                      </small>
                    </div>
                    <DataForm
                      kind="transition"
                      submit="Terima & Selesaikan Pengembalian"
                      after="/app/returns?type=tools&tab=records"
                      fields={[
                        { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                        { name: 'status', label: 'Status berikutnya', type: 'hidden', value: 'Returned' },
                        {
                          name: 'condition',
                          label: 'Hasil pemeriksaan alat',
                          required: true,
                          options: [
                            { value: 'Baik', label: 'Baik (Tidak Rusak)' },
                            { value: 'Rusak Ringan', label: 'Rusak Ringan (Otomatis masuk Laporan Kerusakan)' },
                            { value: 'Rusak Berat', label: 'Rusak Berat (Otomatis masuk Laporan Kerusakan)' },
                            { value: 'Hilang', label: 'Hilang (Otomatis masuk Laporan Kerusakan)' },
                            { value: 'Perlu Pemeriksaan', label: 'Perlu Pemeriksaan' },
                          ],
                          value: 'Baik',
                        },
                        {
                          name: 'evidence_image',
                          label: 'Foto Bukti Pengembalian Alat (Kamera / Upload)',
                          type: 'image',
                          bucket: 'returns',
                          multiple: true,
                          required: true,
                        },
                        { name: 'note', label: 'Catatan penerimaan penanggung jawab lab', type: 'textarea', required: true },
                      ]}
                    />
                  </div>
                )}
                {verifierOrStaff && ['Return Requested', 'Returned'].includes(b.status) && (
                  <DataForm
                    kind="transition"
                    submit={
                      b.status === 'Return Requested'
                        ? 'Verifikasi Diterima Penanggung Jawab Lab'
                        : 'Selesaikan Peminjaman'
                    }
                    after="/app/returns?type=tools&tab=records"
                    fields={[
                      { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                      { name: 'status', label: 'Status berikutnya', type: 'hidden', value: next[b.status] },
                      {
                        name: 'condition',
                        label: 'Hasil pemeriksaan alat',
                        required: true,
                        options: [
                          { value: 'Baik', label: 'Baik (Tidak Rusak)' },
                          { value: 'Rusak Ringan', label: 'Rusak Ringan (Otomatis masuk Laporan Kerusakan)' },
                          { value: 'Rusak Berat', label: 'Rusak Berat (Otomatis masuk Laporan Kerusakan)' },
                          { value: 'Hilang', label: 'Hilang (Otomatis masuk Laporan Kerusakan)' },
                          { value: 'Perlu Pemeriksaan', label: 'Perlu Pemeriksaan' },
                        ],
                        value: returns[0]?.condition_status || 'Baik',
                      },
                      {
                        name: 'evidence_image',
                        label: 'Foto Bukti Pemeriksaan (Opsional)',
                        type: 'image',
                        bucket: 'returns',
                        multiple: true,
                        required: false,
                      },
                      { name: 'note', label: 'Catatan pemeriksaan', type: 'textarea', required: true },
                    ]}
                  />
                )}
                {isBorrower && b.status === 'Borrowed' && (
                  <>
                    <div className="notice" style={{ marginBottom: '12px' }}>
                      <small>Foto langsung atau unggah bukti kondisi alat saat dikembalikan.</small>
                    </div>
                    <DataForm
                      kind="transition"
                      submit="Ajukan Pengembalian"
                      after="/app/returns"
                      fields={[
                        { name: 'borrowing_id', label: 'Transaksi', type: 'hidden', value: id },
                        { name: 'status', label: 'Tindakan', type: 'hidden', value: 'Return Requested' },
                        {
                          name: 'condition',
                          label: 'Kondisi Alat Saat Dikembalikan',
                          required: true,
                          options: [
                            { value: 'Baik', label: 'Tidak Rusak (Kondisi Baik)' },
                            { value: 'Rusak Ringan', label: 'Rusak Ringan (Otomatis masuk Laporan Kerusakan)' },
                            { value: 'Rusak Berat', label: 'Rusak Berat (Otomatis masuk Laporan Kerusakan)' },
                            { value: 'Hilang', label: 'Hilang / Kurang Unit (Otomatis masuk Laporan Kerusakan)' },
                          ],
                          value: 'Baik',
                        },
                        {
                          name: 'evidence_image',
                          label: 'Bukti Foto Kondisi Alat (Kamera / Upload)',
                          type: 'image',
                          bucket: 'returns',
                          multiple: true,
                          required: true,
                        },
                        {
                          name: 'note',
                          label: 'Catatan / Kronologi Kerusakan',
                          type: 'textarea',
                          required: false,
                          hint: 'Wajib diisi jika kondisi alat rusak atau hilang',
                        },
                      ]}
                    />
                  </>
                )}
                {isBorrower && b.status === 'Return Requested' && !verifierOrStaff && (
                  <div className="notice" style={{ marginBottom: '12px' }}>
                    <small>
                      Pengajuan pengembalian beserta bukti foto sudah dikirim. Menunggu verifikasi penerimaan dari
                      penanggung jawab laboratorium.
                    </small>
                  </div>
                )}
                {isClosed && <p>Transaksi telah ditutup.</p>}
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}