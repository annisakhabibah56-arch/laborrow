'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FlaskConical,
  LayoutDashboard,
  Package,
  CalendarDays,
  MapPin,
  ClipboardList,
  Bell,
  Users,
  Building2,
  Tags,
  Wrench,
  ShieldAlert,
  BarChart3,
  History,
  User,
  LogOut,
  DoorOpen,
  Menu,
  X,
} from 'lucide-react';
import { logout } from '@/app/actions';

const roleLabel: Record<string, string> = {
  admin: 'Admin',
  petugas: 'Petugas Lab',
  guru: 'Guru',
  siswa: 'Murid',
  murid: 'Murid',
};

export function isHistoryManager(user?: { role?: string; email?: string; class_name?: string; name?: string } | null): boolean {
  if (!user) return false;
  if (user.role === 'admin' || user.role === 'petugas') return true;
  if (user.role === 'guru') {
    const email = String(user.email || '').toLowerCase();
    const info = `${user.class_name || ''} ${user.name || ''}`.toLowerCase();
    return /\.(gurutik|guruinformatika|gurukomputer)@/.test(email) || /\b(tik|informatika|komputer)\b/.test(info);
  }
  return false;
}

export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" className="brand" onClick={onClick}>
      <span className="brand-icon">
        <FlaskConical size={22} />
      </span>
      <span>
        LABORROW<small>SMART LABORATORY PLATFORM</small>
      </span>
    </Link>
  );
}

export function PublicNav({ user }: { user?: { name: string; role: string } | null }) {
  const displayRole = user ? roleLabel[user.role] || user.role : '';
  return (
    <header className="public-nav">
      <Brand />
      <nav>
        <Link href="/">Beranda</Link>
        <Link href="/about">Tentang</Link>
        <Link href="/catalog">Katalog alat</Link>
        <Link href="/school-map">Denah sekolah</Link>
      </nav>
      {user ? (
        <div className="public-user-actions">
          <Link
            href="/app/profile"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '999px',
              background: '#18181b',
              border: '1px solid #3f3f46',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#f4f4f5',
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: '#f97316',
                color: '#090d16',
                display: 'grid',
                placeItems: 'center',
                fontSize: '0.7rem',
                fontWeight: 800,
              }}
            >
              {user.name.slice(0, 2).toUpperCase()}
            </span>
            <span>
              {user.name.split(' ')[0]} · <small style={{ color: '#fb923c' }}>{displayRole}</small>
            </span>
          </Link>
          <Link className="button primary" href="/app/dashboard">
            <LayoutDashboard size={15} /> Dashboard
          </Link>
          <form action={logout}>
            <button
              aria-label="Keluar"
              title="Keluar"
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 36,
                height: 36,
                borderRadius: '10px',
                background: '#18181b',
                border: '1px solid #3f3f46',
                color: '#f97316',
                cursor: 'pointer',
              }}
            >
              <LogOut size={16} />
            </button>
          </form>
        </div>
      ) : (
        <Link className="button primary" href="/login">
          Masuk/Daftar
        </Link>
      )}
    </header>
  );
}

export const menu = [
  { slug: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'inventory', label: 'Pinjam Alat', icon: Package, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'book-lab', label: 'Pinjam Ruang Lab', icon: DoorOpen, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'returns', label: 'Pengembalian & Selesai', icon: History, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'queue', label: 'Antrean Verifikasi', icon: ClipboardList, roles: ['admin', 'petugas', 'guru'], managerOnly: true },
  { slug: 'borrowings', label: 'Riwayat Peminjaman', icon: ClipboardList, roles: ['admin', 'petugas', 'guru'], managerOnly: true },
  { slug: 'schedules', label: 'Jadwal laboratorium', icon: CalendarDays, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'school-map', label: 'Denah sekolah', icon: MapPin, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'damage', label: 'Laporan kerusakan', icon: ShieldAlert, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'maintenance', label: 'Pemeliharaan', icon: Wrench, roles: ['admin', 'petugas', 'guru'], managerOnly: true },
  { slug: 'laboratories', label: 'Data laboratorium', icon: Building2, roles: ['admin'] },
  { slug: 'categories', label: 'Kategori alat', icon: Tags, roles: ['admin'] },
  { slug: 'users', label: 'Manajemen Pengguna', icon: Users, roles: ['admin'] },
  { slug: 'reports', label: 'Laporan & statistik', icon: BarChart3, roles: ['admin', 'petugas', 'guru'], managerOnly: true },
  { slug: 'notifications', label: 'Notifikasi', icon: Bell, roles: ['admin', 'petugas', 'guru', 'siswa'] },
  { slug: 'activity', label: 'Log aktivitas', icon: History, roles: ['admin'] },
  { slug: 'markers', label: 'Pengaturan marker', icon: MapPin, roles: ['admin'] },
  { slug: 'profile', label: 'Profil saya', icon: User, roles: ['admin', 'petugas', 'guru', 'siswa'] },
];

export function AppShell({
  user,
  section,
  children,
}: {
  user: { name: string; role: string; email?: string; class_name?: string };
  section: string;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentRole = user.role === 'murid' ? 'siswa' : user.role;
  const isTikTeacher = user.role === 'guru' && isHistoryManager(user);
  const displayRole = isTikTeacher ? 'Guru TIK' : roleLabel[user.role] || user.role;
  const allowManagerMenu = isHistoryManager(user);
  const visibleMenu = menu.filter((m) => {
    if (!m.roles.includes(currentRole)) return false;
    if ('managerOnly' in m && m.managerOnly && !allowManagerMenu) return false;
    return true;
  });

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-head-row">
          <Brand onClick={() => setMobileMenuOpen(false)} />
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="school-label">
          <span className="school-mark">LB</span>
          <span>
            Laboratorium Sekolah<small>Tahun ajaran aktif</small>
          </span>
        </div>

        <small className="nav-caption">WORKSPACE · {displayRole.toUpperCase()}</small>
        <nav>
          {visibleMenu.map((m) => (
            <Link
              className={section === m.slug ? 'active' : ''}
              href={'/app/' + m.slug}
              key={m.slug}
              onClick={() => setMobileMenuOpen(false)}
            >
              <m.icon size={18} />
              {m.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-foot">
          <span className="avatar">{user.name.slice(0, 2).toUpperCase()}</span>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user.name}
            <small>{displayRole}</small>
          </span>
          <form action={logout}>
            <button aria-label="Keluar" title="Keluar">
              <LogOut size={18} />
            </button>
          </form>
        </div>
      </aside>

      <div className="app-body">
        <header className="app-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={20} />
            </button>
            <span className="topbar-breadcrumb">
              Workspace <span className="muted">/ {menu.find((m) => m.slug === section)?.label}</span>
            </span>
          </div>

          <div className="actions">
            <span className="school-badge">SMART LABORATORY</span>
            <Link aria-label="Notifikasi" href="/app/notifications" style={{ display: 'grid', placeItems: 'center' }}>
              <Bell size={19} />
            </Link>
            <Link className="avatar" href="/app/profile" title={user.name}>
              {user.name.slice(0, 2).toUpperCase()}
            </Link>
          </div>
        </header>
        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <Brand />
      <p>Borrow Better. Learn Smarter.</p>
      <nav>
        <Link href="/about">Tentang</Link>
        <Link href="/how-it-works">Cara kerja</Link>
        <Link href="/setup">Konfigurasi</Link>
        <Link href="/demo-struktur">Lab struktur data</Link>
      </nav>
      <small>© {new Date().getFullYear()} LABORROW · Smart Laboratory Platform</small>
    </footer>
  );
}