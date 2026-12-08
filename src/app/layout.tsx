import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'LABORROW — Borrow Better. Learn Smarter.', template: '%s | LABORROW' },
  description: 'Platform digital pengelolaan inventaris, jadwal, dan peminjaman laboratorium sekolah.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}