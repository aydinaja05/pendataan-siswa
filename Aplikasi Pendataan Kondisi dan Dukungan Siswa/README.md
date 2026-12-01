# Aplikasi Pendataan Kondisi dan Dukungan Siswa

Tugas Pemrograman Web — XI RPL, SMKN 8 Malang. Seluruh data di dalamnya merupakan **data dummy fiktif**.

## Cara Menjalankan di Laragon

1. Buka **Laragon** dan klik **Start All** (pastikan layanan **MySQL** aktif pada port `3306`).
2. Buka terminal di folder proyek ini, lalu import database dengan perintah: `mysql -u root < skema.sql`
3. Pastikan file `.env` sudah terisi konfigurasi database lokal, lalu install package dengan perintah: `npm install`
4. Isi akun dummy ke database dengan perintah: `node seed.js`
5. Jalankan server dengan perintah: `node app.js` — lalu buka browser dan akses **`http://localhost:3000`** (otomatis mengarah ke halaman `/login`).

## Ringkasan Fitur & Arsitektur

* **MVC & Server-Side Rendering (EJS):** Backend dibangun menggunakan Node.js, Express, dan MySQL (`mysql2/promise`), merender tampilan HTML dinamis secara langsung dari sisi server menggunakan *template engine* **EJS** (`views/`).
* **Autentikasi & Hak Akses:** Password di-hash menggunakan `bcrypt`, sesi pengguna dikelola `express-session`, dan rute dipisahkan ketat menggunakan *middleware* (`isAuthenticated` & `hasRole`) antara role `siswa` dan `petugas`.
* **Siswa (`/siswa/pengajuan`):** Mengisi atau memperbarui 1 pengajuan kondisi diri, tersedia opsi privasi *"Tidak ingin menjawab"*, serta melihat status tindak lanjut dan pesan arahan dari petugas.
* **Petugas (`/petugas/dashboard`):** Melihat ringkasan jumlah per status, meninjau detail kondisi siswa, memperbarui status/pesan/catatan internal, mencetak rekap laporan PDF (`/petugas/ekspor` tanpa identitas pribadi siswa), serta memantau riwayat `audit_log`.
* **Keamanan Data:** Seluruh kueri SQL menggunakan *prepared statement* placeholder `?` untuk mencegah *SQL Injection*, dan kolom `catatan_internal` tidak pernah diambil maupun ditampilkan pada antarmuka siswa.

## Struktur Direktori

* `app.js` — *Entry point* server Express, konfigurasi EJS, *session*, dan *mounting* seluruh rute.
* `config/db.js` — Konfigurasi *connection pool* MySQL menggunakan `mysql2/promise`.
* `middlewares/authMiddleware.js` — Validasi sesi login dan pembatasan hak akses berbasis role.
* `routes/` — Pemetaan endpoint URL (`authRoutes.js`, `siswaRoutes.js`, `petugasRoutes.js`).
* `controllers/` — Logika bisnis, eksekusi kueri SQL, pencatatan `audit_log`, dan rendering EJS (`authController.js`, `siswaController.js`, `petugasController.js`).
* `views/` — Template antarmuka `.ejs` (`login.ejs`, `siswa/pengajuan.ejs`, `petugas/dashboard.ejs`, `petugas/laporan_pdf.ejs`).
* `seed.js` — Skrip pengisi data awal (*dummy*) beserta enkripsi password `bcrypt`.

## Akun Dummy

| Role | Username | Password |
| :--- | :--- | :--- |
| petugas | `petugas1` | `petugas123` |
| siswa | `siswa1` | `siswa123` |
| siswa | `siswa2` | `siswa456` |

## Skenario Pengujian

| No | Skenario | Langkah | Hasil yang Diharapkan |
| :--- | :--- | :--- | :--- |
| 1 | Login gagal | Masuk menggunakan password salah | Muncul pesan error pada halaman `/login`, gagal masuk |
| 2 | Validasi kosong | Login siswa, simpan form tanpa mengisi kolom wajib | Data ditolak, muncul peringatan validasi |
| 3 | Opsi privasi | Pilih *"Tidak ingin menjawab"* pada kondisi sensitif | Formulir tetap valid dan tersimpan ke database |
| 4 | Akses lintas role | Login `siswa1`, lalu akses URL `/petugas/dashboard` | Ditolak dengan status `403 Forbidden` |
| 5 | Catatan internal | Petugas isi catatan internal; login kembali sebagai `siswa1` | Siswa hanya melihat status & pesan, tanpa catatan internal |
| 6 | Audit log | Petugas login, buka dashboard, ubah status, cetak PDF | Seluruh aktivitas tercatat rapi di tabel Audit Log |