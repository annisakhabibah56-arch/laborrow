import { QueuePage } from '@/components/coursework-pages';
import { StructureLab } from '@/components/structure-lab';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PublicNav, Footer, AppShell, menu, isHistoryManager } from '@/components/layout';
import {
  Catalog,
  MapView,
  InventoryDetail,
  Dashboard,
  Borrowings,
  Tracking,
  LabBookingPage,
  PageTitle,
  Empty,
  SetupNotice,
} from '@/components/views';
import { Management, Reports } from '@/components/management';
import { DataForm, RoleLoginForm } from '@/components/ui';
import { configured } from '@/lib/supabase/server';
import { profile, requireUser } from '@/lib/auth';
import { rows } from '@/lib/data';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

const roleDisplay: Record<string, string> = {
  admin: 'Admin',
  petugas: 'Petugas Lab',
  laboran: 'Petugas Lab',
  guru: 'Guru',
  siswa: 'Murid',
  murid: 'Murid',
};

export default async function Page(props: Props) {
  const { path } = await props.params;
  const params = await props.searchParams;
  const section = path[0];
  const user = await profile();
  let content: React.ReactNode;

  if (['admin', 'guru', 'murid', 'siswa'].includes(section)) {
    const u = await requireUser();
    const targetRole = section === 'murid' ? 'siswa' : section;
    const rawRole = String(u.role || '').toLowerCase();
    const normalizedUserRole =
      rawRole === 'murid' ? 'siswa' : rawRole === 'laboran' ? 'petugas' : rawRole;
    if (normalizedUserRole !== targetRole) {
      redirect('/app/dashboard?denied=1');
    }
    redirect('/app/' + (path[1] || 'dashboard'));
  }

  if (section === 'app') {
    const u = await requireUser();
    const s = path[1] || 'dashboard';
    if (s === 'draft' || s === 'explorer') redirect('/app/inventory');
    if (s === 'settings') redirect('/app/dashboard');

    const m = menu.find((m) => m.slug === s);
    if (!m) {
      redirect('/app/dashboard?denied=1');
    }

    const rawRole = String(u.role || '').toLowerCase();
    const normalizedUserRole =
      rawRole === 'murid' ? 'siswa' : rawRole === 'laboran' ? 'petugas' : rawRole;
    const isBorrowingDetail = s === 'borrowings' && Boolean(path[2]);

    if (!isBorrowingDetail && !m.roles.includes(normalizedUserRole)) {
      redirect('/app/dashboard?denied=1');
    }

    if ('managerOnly' in m && m.managerOnly && !isHistoryManager(u)) {
      if (s === 'borrowings' && !path[2]) redirect('/app/returns');
      if (s !== 'borrowings') redirect('/app/dashboard?denied=1');
    }

    if (s === 'queue') {
      content = (
        <QueuePage
          user={u as { id: string; role: string; email?: string; name?: string; class_name?: string }}
          params={params}
        />
      );
    } else if (s === 'dashboard') {
      content = (
        <>
          {params.denied === '1' && (
            <div className="notice danger">
              <strong>Akses ditolak</strong>
              <p>
                Akun Anda ({roleDisplay[normalizedUserRole] || u.role}) tidak memiliki izin untuk membuka halaman
                khusus Admin / Pengelola tersebut.
              </p>
            </div>
          )}
          <Dashboard user={u} />
        </>
      );
    } else if (s === 'inventory' && !params.new && !params.edit) {
      content = <Catalog params={params} user={u} />;
    } else if (s === 'book-lab') {
      content = <LabBookingPage user={u} params={params} />;
    } else if (s === 'borrowings') {
      content = path[2] ? <Tracking id={path[2]} user={u} params={params} /> : <Borrowings params={params} user={u} />;
    } else if (s === 'returns') {
      content = <Borrowings returns params={params} user={u} />;
    } else if (s === 'school-map' || s === 'markers') {
      content = <MapView selected={params.lab} edit={s === 'markers'} />;
    } else if (s === 'reports') {
      content = <Reports params={params} user={u} />;
    } else if (s === 'profile') {
      content = (
        <>
          <PageTitle
            title="Profil saya"
            description="Informasi akun dan identitas sekolah yang terhubung otomatis saat meminjam alat atau ruang lab."
          />
          <div className="card">
            <p>
              {u.email} · {roleDisplay[u.role] || u.role}
            </p>
            <DataForm
              kind="profile"
              fields={[
                { name: 'name', label: 'Nama lengkap', value: u.name, required: true },
                {
                  name: 'class_name',
                  label: 'Kelas / Mata Pelajaran',
                  value: u.class_name,
                  hint: 'Contoh: XI - 2 (untuk murid) atau Guru Kimia / Guru TIK (untuk guru)',
                },
                { name: 'phone', label: 'Nomor telepon', value: u.phone },
                { name: 'profile_image', label: 'Foto profil', type: 'image', bucket: 'profiles' },
              ]}
            />
          </div>
        </>
      );
    } else {
      if (s === 'inventory' && !isHistoryManager(u)) redirect('/app/inventory');
      content = <Management section={s} params={params} user={u} />;
    }

    const activeSidebarSection =
      s === 'borrowings' && path[2]
        ? params.mode === 'verification'
          ? 'queue'
          : params.mode === 'returns'
            ? 'returns'
            : isHistoryManager(u)
              ? 'borrowings'
              : 'returns'
        : s;

    return (
      <AppShell user={u} section={activeSidebarSection}>
        {content}
      </AppShell>
    );
  }

  if (['login', 'register'].includes(section) && user) {
    redirect('/app/dashboard');
  }

  if (section === 'demo-struktur')
    content = (
      <>
        <PageTitle
          title="Laboratorium struktur data"
          description="Latihan terpisah untuk memahami operasi yang digunakan LABORROW."
        />
        <StructureLab />
      </>
    );
  else if (section === 'catalog') content = <Catalog params={params} user={user} />;
  else if (section === 'school-map') content = <MapView selected={params.lab} />;
  else if (section === 'inventory' && path[1])
    content = configured() ? <InventoryDetail id={path[1]} user={user} /> : <SetupNotice />;
  else if (section === 'laboratories' && path[1]) {
    const lab = (await rows('laboratories')).find((l) => l.id === path[1]);
    content = lab ? (
      <>
        <PageTitle title={lab.name} description={`${lab.laboratory_code} · ${lab.type}`} />
        <div className="card">
          <p>{lab.description || 'Deskripsi belum ditambahkan.'}</p>
          <p>{[lab.building, lab.floor, lab.room_number].filter(Boolean).join(' · ')}</p>
          <Link className="button primary" href={'/catalog?lab=' + lab.id}>
            Lihat inventaris
          </Link>{' '}
          <Link className="button" href={'/school-map?lab=' + lab.id}>
            Lihat di denah sekolah
          </Link>
        </div>
      </>
    ) : (
      <Empty text="Laboratorium tidak ditemukan." />
    );
  } else if (['login', 'register', 'forgot-password', 'reset-password'].includes(section)) {
    const kind = section === 'forgot-password' ? 'forgot' : section === 'reset-password' ? 'reset' : section;
    content = (
      <div className="auth-layout">
        <div className="auth-intro">
          <span className="eyebrow">WELCOME TO LABORROW</span>
          <h1>
            Langkah kecil.
            <br />
            Eksperimen besar.
          </h1>
          <p>Semua kebutuhan laboratorium sekolah, dalam satu ruang digital.</p>
          <div className="auth-quote">
            “Borrow Better.
            <br />
            Learn Smarter.”
          </div>
        </div>
        <div className="card auth-card">
          <h2>
            {(
              {
                login: 'Selamat datang kembali',
                register: 'Buat akun LABORROW',
                forgot: 'Lupa password?',
                reset: 'Atur password baru',
              } as Record<string, string>
            )[kind]}
          </h2>
          <p>
            {kind === 'register'
              ? 'Akun baru terdaftar sebagai murid. Role guru diberikan oleh admin.'
              : 'Gunakan akun sekolah untuk melanjutkan.'}
          </p>
          {!configured() && <SetupNotice />}
          {kind === 'login' ? (
            <RoleLoginForm />
          ) : (
            <DataForm
              kind={kind}
              auth
              submit={kind === 'register' ? 'Daftar' : kind === 'forgot' ? 'Kirim tautan reset' : 'Simpan password'}
              fields={[
                ...(kind === 'register'
                  ? [
                      { name: 'name', label: 'Nama lengkap', required: true },
                      {
                        name: 'class_name',
                        label: 'Kelas / Mata Pelajaran',
                        required: false,
                        hint: 'Murid: isi kelas (mis. XI - 2) · Guru: isi mapel (mis. Guru Kimia / Guru TIK)',
                      },
                    ]
                  : []),
                ...(kind !== 'reset' ? [{ name: 'email', label: 'Email', type: 'email', required: true }] : []),
                ...(kind !== 'forgot'
                  ? [{ name: 'password', label: 'Password', type: 'password', required: true, hint: 'Minimal 10 karakter' }]
                  : []),
              ]}
            />
          )}
          <div className="auth-links">
            <Link href="/forgot-password">Lupa password?</Link>
            <Link href={kind === 'login' ? '/register' : '/login'}>
              {kind === 'login' ? 'Buat akun' : 'Kembali masuk'}
            </Link>
          </div>
        </div>
      </div>
    );
  } else if (section === 'about')
    content = (
      <>
        <PageTitle
          title="Lebih mudah mengelola. Lebih siap belajar."
          description="LABORROW menghubungkan Laboratory dan Borrow dalam satu platform."
        />
        <div className="card prose">
          <h2>Dibangun untuk keseharian laboratorium sekolah</h2>
          <p>
            LABORROW membantu murid dan guru mencari alat, mengajukan peminjaman alat maupun ruang laboratorium, dan memantau posisi secara langsung di denah 2D.
          </p>
          <p>Guru dan admin mengelola persetujuan, penyerahan, pemeriksaan pengembalian, serta perawatan inventaris.</p>
          <Link className="button primary" href="/catalog">
            Jelajahi katalog inventaris
          </Link>
        </div>
      </>
    );
  else if (section === 'how-it-works')
    content = (
      <>
        <PageTitle
          title="Dari kebutuhan menjadi pengalaman belajar."
          description="Alur peminjaman yang jelas untuk seluruh warga sekolah."
        />
        <div className="grid three">
          {[
            ['Temukan alat atau ruang', 'Cari inventaris portabel atau cek ketersediaan ruang lab di denah 2D.'],
            ['Ajukan langsung tanpa draft', 'Isi jumlah unit, jadwal praktikum, dan kelas tujuan.'],
            ['Tunggu persetujuan', 'Penanggung jawab lab memeriksa jadwal dan menyetujui permintaan.'],
            ['Ambil & gunakan', 'Gunakan ruang lab atau bawa alat ke ruang kelas sesuai jadwal.'],
            ['Ajukan pengembalian', 'Serahkan alat sesuai batas waktu untuk diperiksa kembali.'],
            ['Pemeriksaan & selesai', 'Penanggung jawab lab memeriksa kondisi sebelum menutup transaksi.'],
          ].map(([t, d]) => (
            <div className="card" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </>
    );
  else if (section === 'setup')
    content = (
      <>
        <PageTitle title="Sambungkan LABORROW ke Supabase" description="Kode aplikasi siap dikonfigurasi." />
        <div className="card prose">
          <ol>
            <li>
              Buat proyek Supabase bernama <code>laborrow_db</code>.
            </li>
            <li>
              Jalankan seluruh SQL pada <code>supabase/migrations</code> secara berurutan, lalu <code>supabase/seed.sql</code>.
            </li>
            <li>
              Salin <code>.env.example</code> menjadi <code>.env.local</code> dan isi kredensial Supabase.
            </li>
          </ol>
          <a className="button primary" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">
            Buka Supabase
          </a>
        </div>
      </>
    );
  else notFound();

  return (
    <>
      <PublicNav user={user} />
      <main className="page-width public-content">{content}</main>
      <Footer />
    </>
  );
}