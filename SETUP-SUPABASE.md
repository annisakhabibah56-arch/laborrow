# Panduan Konfigurasi Database Supabase — LABORROW

Dokumen ini berisi langkah-langkah untuk menyiapkan database, autentikasi, penyimpanan foto (*Storage*), dan akun admin pertama pada aplikasi **LABORROW — Smart Laboratory Platform**.

---

## 1. Membuat Proyek Baru di Supabase

1. Buka [https://supabase.com](https://supabase.com) dan masuk ke akun Anda.
2. Klik **New Project**, lalu isi nama proyek (misalnya `laborrow-db`), password database, dan pilih wilayah server terdekat (**Southeast Asia / Singapore**).
3. Simpan password database di tempat aman, lalu tunggu hingga proses penyediaan proyek selesai.

---

## 2. Menjalankan Migrasi Skema & Data Awal (SQL Editor)

Buka menu **SQL Editor** di dashboard proyek Supabase, klik **New query**, lalu salin dan jalankan isi file SQL berikut **secara berurutan**:

| No | File | Fungsi |
| :-: | :--- | :--- |
| 1 | `supabase/migrations/001_schema.sql` | Membuat tabel inti (`profiles`, `laboratories`, `categories`, `inventory`, `borrowings`, `borrowing_details`, `borrowing_logs`, `returns`, `schedules`, `damage_reports`, `maintenance_records`, `notifications`, `activity_logs`, `school_maps`, `settings`), fungsi bantu hak akses (`app_role()`, `manages()`), *trigger* pembuatan profil saat pendaftaran, dan kebijakan *Row Level Security* (RLS). |
| 2 | `supabase/migrations/002_transactions.sql` | Membuat fungsi transaksi dan *state machine* peminjaman (`request_borrowing`, `transition_borrowing`, `save_inventory`, `record_maintenance`, dan lainnya) agar perubahan status dan stok berjalan atomik. |
| 3 | `supabase/migrations/003_storage.sql` | Membuat enam *bucket* penyimpanan (`inventory`, `laboratories`, `school-maps`, `profiles`, `damage`, `returns`) beserta kebijakan akses unggah foto. |
| 4 | `supabase/migrations/004_reminders.sql` | Menambahkan fungsi `notify_due_borrowings()` untuk membuat notifikasi peminjaman yang segera jatuh tempo atau terlambat. |
| 5 | `supabase/migrations/005_coursework.sql` | Menambahkan kolom urutan antrean FIFO (`queue_order`) pada `borrowings` beserta indeksnya, dan membungkus `request_borrowing` agar pengajuan masuk antrean secara berurutan. |
| 6 | `supabase/seed.sql` | Mengisi data awal laboratorium (Lab Biologi, Fisika, Kimia, LABKOM 1–4, dan Ruang Server), kategori alat, serta koordinat denah **SMA Negeri 1 Lamongan**. |

> **Catatan penting**
> - Pastikan setiap file selesai dengan status `Success` sebelum melanjutkan ke file berikutnya.
> - Migrasi 001–005 **tidak dirancang untuk dijalankan ulang** pada database yang sama (akan muncul error seperti `relation already exists`). Jika ingin mengulang dari awal, buat proyek Supabase baru atau reset database. File `seed.sql` aman dijalankan ulang untuk data laboratorium.

### Verifikasi hasil migrasi

Jalankan query berikut di SQL Editor untuk memastikan semuanya terbentuk:

```sql
-- 15 tabel inti harus muncul
select table_name from information_schema.tables
where table_schema = 'public' order by table_name;

-- 6 bucket harus muncul
select id, public from storage.buckets order by id;

-- 8 laboratorium dari seed
select laboratory_code, name from laboratories order by laboratory_code;
```

---

## 3. Mengambil Kunci API & Mengatur `.env.local`

1. Di dashboard Supabase, buka **Project Settings** (ikon gerigi) → **API**.
2. Salin **Project URL** dan kunci API (`anon` / `publishable` serta `service_role`).
3. Buat file **`.env.local`** di folder utama proyek lokal (atau masukkan ke **Settings → Environment Variables** pada proyek **Vercel**):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-atau-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

| Variabel | Keterangan |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Alamat proyek Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Kunci publik (`anon`/`publishable`); aman terbaca di browser karena akses dibatasi RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci rahasia yang **melewati RLS**. Hanya untuk server. |
| `NEXT_PUBLIC_SITE_URL` | Alamat dasar aplikasi, dipakai sebagai tujuan tautan konfirmasi email dan reset password. Di Vercel isi dengan alamat produksi, misalnya `https://laborrow.vercel.app`. |

> ⚠️ **Jangan pernah meng-commit `.env.local` ke GitHub** dan jangan menaruh `SUPABASE_SERVICE_ROLE_KEY` di kode, chat, atau tangkapan layar. Jika kunci pernah bocor, buat ulang (*rotate*) di **Project Settings → API**, lalu perbarui `.env.local` dan Vercel.

---

## 4. Mengatur Autentikasi

Tautan konfirmasi email dan reset password mengarah ke `/auth/callback`, jadi alamat aplikasi harus didaftarkan:

1. Buka **Authentication → URL Configuration**.
2. Isi **Site URL** dengan alamat produksi (misalnya `https://laborrow.vercel.app`).
3. Pada **Redirect URLs**, tambahkan:
   - `http://localhost:3000/**`
   - `http://127.0.0.1:3000/**` (skrip `npm run dev` berjalan di alamat ini)
   - `https://laborrow.vercel.app/**`
4. *(Opsional, untuk uji coba)* Buka **Authentication → Providers → Email**, lalu matikan **Confirm email** agar akun baru langsung bisa masuk tanpa verifikasi email. Aktifkan kembali untuk penggunaan sebenarnya.

---

## 5. Membuat Akun Admin Pertama

Akun baru yang mendaftar lewat aplikasi selalu berperan `siswa`. Peran lain diberikan lewat SQL Editor.

1. Jalankan aplikasi (`npm run dev`), lalu daftar lewat halaman registrasi.
2. Naikkan peran akun tersebut menjadi admin:

```sql
update profiles set role = 'admin' where email = 'email-anda@contoh.com';
```

3. Keluar lalu masuk kembali. Admin dapat mengatur akun dan peran pengguna lain dari dalam aplikasi.

### Menetapkan Petugas Lab (opsional)

Peran yang tersedia: `admin`, `laboran` (Petugas Lab), `guru`, dan `siswa`. Petugas Lab hanya dapat mengelola laboratorium yang menetapkannya sebagai penanggung jawab:

```sql
-- 1) jadikan akun sebagai Petugas Lab
update profiles set role = 'laboran' where email = 'petugas@contoh.com';

-- 2) tetapkan laboratorium yang menjadi cakupannya (contoh: lab IPA)
update laboratories
set responsible_user_id = (select id from profiles where email = 'petugas@contoh.com')
where laboratory_code in ('BIO', 'FIS', 'KIM');
```

Gunakan cara yang sama untuk pengelola Lab Komputer (`KOM-1` sampai `KOM-4`, `SRV`).

---

## 6. Menjadwalkan Pengingat Jatuh Tempo (opsional)

Fungsi `notify_due_borrowings()` dari migrasi 004 tidak berjalan otomatis. Untuk memicunya berkala, aktifkan ekstensi **pg_cron** (**Database → Extensions**) atau gunakan **Integrations → Cron** di Supabase, lalu jadwalkan perintah:

```sql
select public.notify_due_borrowings();
```

Sebagai contoh, jalankan setiap jam. Untuk uji coba, perintah di atas juga dapat dijalankan manual di SQL Editor. Notifikasi tidak akan terduplikasi di hari yang sama karena memakai `dedupe_key`.

---

## 7. Pemecahan Masalah

| Gejala | Kemungkinan penyebab dan solusi |
| :--- | :--- |
| `relation ... already exists` saat menjalankan migrasi | Migrasi sudah pernah dijalankan. Gunakan proyek baru atau reset database. |
| `relation ... does not exist` | Urutan file salah. Pastikan 001 → 005 → seed dijalankan berurutan. |
| Aplikasi menampilkan pemberitahuan konfigurasi belum lengkap | Variabel di `.env.local` belum terisi atau server belum dimulai ulang setelah mengubahnya. |
| Tautan konfirmasi email atau reset password gagal | `NEXT_PUBLIC_SITE_URL` atau **Redirect URLs** belum sesuai alamat yang dipakai (lihat bagian 4). |
| Email konfirmasi tidak datang | Layanan email bawaan Supabase dibatasi jumlah kirimnya. Matikan **Confirm email** untuk uji coba atau pasang SMTP sendiri. |
| Unggah foto ditolak | Migrasi 003 belum dijalankan, atau berkas lebih dari 5 MB, atau bukan JPEG/PNG/WebP. |
| Akun tidak bisa mengelola laboratorium | Peran belum `laboran`/`admin`, atau `responsible_user_id` laboratorium belum diisi. |


