# LABORROW — Smart Laboratory Platform

Aplikasi web manajemen peminjaman alat dan ruang laboratorium sekolah berbasis peran (*Role-Based Access Control*), dengan studi kasus **SMA Negeri 1 Lamongan**.
Proyek Akhir Mata Kuliah **Struktur Data** · S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya.

🌐 **Live Aplikasi (Vercel):** [https://laborrow.vercel.app](https://laborrow.vercel.app)
📦 **Repositori GitHub:** [https://github.com/annisakhabibah56-arch/laborrow](https://github.com/annisakhabibah56-arch/laborrow)

---

## 1. Masalah

Pengelolaan peminjaman alat dan ruang laboratorium di banyak sekolah masih dilakukan secara manual melalui buku catatan dan pencatatan konvensional. Hal ini menimbulkan beberapa kendala utama:

- **Jejak peminjaman tidak tercatat rapi**, sehingga alat rentan hilang atau rusak tanpa kejelasan penanggung jawab.
- **Jadwal penggunaan ruang lab sering bentrok** antar kelas atau mata pelajaran.
- **Antrean pengajuan menumpuk** tanpa urutan prioritas waktu pengajuan yang adil.
- **Rekapitulasi stok dan laporan kondisi alat** sulit dipantau secara *real-time* oleh petugas lab maupun pihak sekolah.

**Pihak yang terdampak:** Murid, Guru, Petugas Lab (Laboran), dan Admin Sekolah.

---

## 2. Tujuan

1. **Digitalisasi alur peminjaman** alat dan ruang laboratorium secara terintegrasi, mulai dari pengajuan, verifikasi, pengambilan, hingga pengembalian.
2. **Penerapan pemisahan hak akses (*RBAC*)** yang aman untuk empat peran pengguna: **Murid (`siswa`)**, **Guru (`guru`)**, **Petugas Lab (`laboran`)**, dan **Admin (`admin`)**.
3. **Implementasi nyata struktur data** (*Stack, Queue, Doubly Linked List, Tree + Rekursi,* dan *Graph*) langsung pada fitur inti aplikasi.

**Keterkaitan SDGs:**
- **SDG 4 (Pendidikan Berkualitas):** Praktikum berjalan lebih terencana dan jadwal ruang laboratorium terhindar dari bentrok.
- **SDG 12 (Konsumsi dan Produksi yang Bertanggung Jawab):** Pemantauan kondisi dan pemeliharaan alat memperpanjang usia pakai inventaris laboratorium.

---

## 3. Solusi dan Fitur Utama

| Fitur | Deskripsi Solusi |
| :--- | :--- |
| **Katalog Inventaris & Peminjaman Alat** | Pencarian alat berdasarkan laboratorium, kategori, dan ketersediaan stok secara *real-time*. |
| **Draf Praktikum (*Multi-Item*)** | Pengguna dapat menyusun beberapa alat dalam satu draf praktikum sekaligus lengkap dengan fitur *Undo/Redo*. |
| **Booking Ruang Laboratorium** | Penjadwalan ruang lab dengan deteksi otomatis untuk menolak jadwal yang tumpang tindih. |
| **Antrean Verifikasi FIFO** | Pengajuan peminjaman diproses secara adil sesuai urutan masuk (*First-In, First-Out*) per laboratorium. |
| **Pengembalian & Bukti Foto** | Verifikasi kondisi barang saat kembali disertai dokumentasi foto dan pencatatan pemeliharaan/perbaikan. |
| **Denah Sekolah Interaktif** | Visualisasi posisi ruang lab & kelas, rute terpendek menuju lab, serta pencarian lab kosong terdekat. |
| **Lab Struktur Data (`/demo-struktur`)** | Halaman simulasi interaktif untuk menguji operasi *Stack, Queue,* dan *Doubly Linked List* tanpa perlu login. |

**Pembagian Hak Akses (`profiles.role`):**
- **`siswa` (Murid) & `guru`:** Melihat katalog, menyusun draf peminjaman, meminjam alat/ruang, dan memantau status pengajuan sendiri.
- **`laboran` (Petugas Lab) & Guru TIK:** Memverifikasi antrean peminjaman, mengecek kondisi pengembalian, serta mengelola inventaris sesuai laboratorium cakupan.
- **`admin`:** Memiliki akses penuh terhadap seluruh data laboratorium, pengaturan denah, manajemen akun, dan pengaturan peran pengguna.

---

## 4. Penjelasan Struktur Data

Implementasi struktur data ditulis secara manual di `src/lib/structures.ts`, `src/lib/inventory-structures.ts`, `src/lib/data-structures.ts`, dan `src/lib/map-data.ts`.

| Struktur Data | Implementasi pada Fitur | Operasi Utama | Alasan Pemilihan & Kompleksitas |
| :--- | :--- | :--- | :--- |
| **Stack** *(2 tumpukan: Undo & Redo)* | Riwayat perubahan pada **Draf Peminjaman** (`borrowing-draft.tsx`) | `push`, `pop`, `peek`, `clear` | Aksi terakhir harus dapat dibatalkan lebih dulu (**LIFO**). Aksi baru otomatis mengosongkan stack Redo. **Kompleksitas:** $O(1)$. |
| **Queue** *(Berbasis node `head` & `tail`)* | **Antrean Verifikasi** pengajuan per laboratorium (`queue-panel.tsx`) | `enqueue`, `dequeue`, `peek` | Pengajuan yang masuk lebih awal wajib diproses lebih dulu (**FIFO**). **Kompleksitas:** $O(1)$ per operasi. |
| **Doubly Linked List** *(Pointer `prev` & `next`)* | Pengelolaan daftar item di dalam **Draf Praktikum** (`borrowing-draft.tsx`) | `append`, `remove`, `find`, `update`, `next`, `previous` | Memudahkan penyisipan, penghapusan, dan navigasi urutan alat tanpa menggeser seluruh elemen array. **Kompleksitas:** $O(n)$ untuk pencarian/hapus. |
| **Tree + Rekursi** | Hierarki **Laboratorium → Kategori → Alat** & perhitungan total stok (`calculateTreeStockRecursive`) | Traversal, pencarian simpul, penjumlahan stok rekursif | Data inventaris bersifat bertingkat (hierarkis); total stok dihitung dari *leaf* ke induk secara rekursif di kode, bukan dengan `SUM()` database. **Kompleksitas:** $O(n)$. |
| **Graph** *(Tak berarah & berbobot)* | **Denah Sekolah Interaktif** (`map-data.ts`, `map.tsx`) | **Dijkstra** (jarak terpendek), **BFS** (langkah/segmen tersedikit), pencarian **Lab Kosong Terdekat** | Jalur koridor antar ruang kelas, gerbang, dan laboratorium membentuk jaringan rute. **Kompleksitas:** BFS $O(V + E)$, Dijkstra $O(V^2)$. |
| **Database multi-user** | Supabase PostgreSQL dengan Row Level Security | Autentikasi, kebijakan RLS, fungsi transaksi | Banyak pengguna bersamaan dengan hak akses berbeda. |

**Kelebihan dan keterbatasan:** Stack dan Queue sangat cepat tetapi hanya mengakses satu ujung. Linked list mudah disisipi tetapi pencarian harus menelusuri dari awal. Tree ideal untuk hierarki tetapi satu simpul tidak bisa memiliki dua induk. Graph paling fleksibel untuk jaringan rute tetapi algoritmanya lebih kompleks. Dijkstra yang dipakai memilih simpul dengan pemindaian linear, cukup untuk graph denah sekolah yang kecil; untuk graph besar dapat diganti priority queue.

---

## 5. Cara Menjalankan Aplikasi Secara Lokal

### Prasyarat
- **Node.js** versi 20 atau lebih baru
- Akun dan proyek **[Supabase](https://supabase.com)**

### Langkah Instalasi

```bash
# 1. Clone repositori ini
git clone https://github.com/annisakhabibah56-arch/laborrow.git
cd laborrow

# 2. Pasang seluruh dependensi
npm install
```

**3. Siapkan database.** Di Supabase, buka **SQL Editor** lalu jalankan berurutan:

1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_transactions.sql`
3. `supabase/migrations/003_storage.sql`
4. `supabase/migrations/004_reminders.sql`
5. `supabase/migrations/005_coursework.sql`
6. `supabase/seed.sql` (data lab, kategori, dan denah SMAN 1 Lamongan)

**4. Buat file `.env.local`** di folder aplikasi:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable/anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

> ⚠️ **Jangan pernah meng-commit `.env.local`.** `SUPABASE_SERVICE_ROLE_KEY` melewati RLS dan hanya boleh dipakai di server.
> File ini sudah masuk `.gitignore`; pastikan tidak ikut ter-upload.

**5. Jalankan aplikasi:**

```bash
npm run dev        # http://127.0.0.1:3000
```

**6. Buat akun admin pertama.** Daftar lewat halaman registrasi (akun baru otomatis berperan `siswa`), lalu naikkan perannya lewat SQL Editor:

```sql
update profiles set role = 'admin' where email = 'email-anda@contoh.com';
```

Admin kemudian dapat mengatur akun dan peran lain.

### Perintah lain

```bash
npm run build       # build produksi
npm run start       # jalankan hasil build
npm run typecheck   # cek tipe TypeScript
npm test            # uji struktur data dan database (tanpa koneksi Supabase)
npm run benchmark   # ukur waktu operasi struktur data
```

Halaman **`/demo-struktur`** memperlihatkan Stack, Queue, dan Doubly Linked List secara interaktif tanpa login.