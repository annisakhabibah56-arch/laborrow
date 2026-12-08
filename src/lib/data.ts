import { db, configured } from '@/lib/supabase/server';

export type Row = Record<string, any>;

export const labels: Record<string, string> = {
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
  Overdue: 'Terlambat',
  active: 'Aktif',
  inactive: 'Nonaktif',
  repair: 'Dalam perbaikan',
  scheduled: 'Disetujui & Terjadwal',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  Baik: 'Baik',
  'Sangat Baik': 'Sangat Baik',
  'Perlu Pemeriksaan': 'Perlu Pemeriksaan',
  'Rusak Ringan': 'Rusak Ringan',
  'Rusak Berat': 'Rusak Berat',
  Hilang: 'Hilang',
  'Dalam Perbaikan': 'Dalam Perbaikan',
};

export function dateTime(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

export function overdue(b: Row) {
  if (!b?.expected_return_date) return false;
  if (!['Borrowed', 'Return Requested'].includes(b.status)) return false;
  return Date.parse(b.expected_return_date) < Date.now();
}

export async function rows(table: string, orderCol = 'created_at', ascending = false): Promise<Row[]> {
  if (!configured()) return [];
  const client = await db();
  const { data, error } = await client.from(table).select('*').order(orderCol, { ascending });
  if (error) return [];
  return (data || []) as Row[];
}

export async function signedImage(bucket: string, path?: string | null): Promise<string | null> {
  if (!path) return null;
  let cleanPath = String(path).trim();
  if (!cleanPath) return null;
  if (/^https?:\/\//i.test(cleanPath)) return cleanPath;
  if (cleanPath.startsWith(`${bucket}/`)) {
    cleanPath = cleanPath.slice(bucket.length + 1);
  }
  cleanPath = cleanPath.replace(/^\/+/, '');
  if (!cleanPath) return null;
  return `/api/evidence?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(cleanPath)}`;
}