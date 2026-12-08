'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="page-width"><h1>Halaman belum dapat dimuat.</h1><p>Periksa koneksi atau konfigurasi database lalu coba kembali.</p><button className="button primary" onClick={reset}>Coba lagi</button></main>;}
