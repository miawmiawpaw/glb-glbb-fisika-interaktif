# Lab Gerak — Pembelajaran Interaktif Fisika GLB & GLBB

**Fadlan Ahmad Kamil** — NIM 2507431064

Projek ini dibuat berdasarkan SRS dan bertujuan untuk memenuhi absensi yang kurang pada mata kuliah RPLM.

Aplikasi web untuk belajar Gerak Lurus Beraturan, Gerak Lurus Berubah Beraturan, dan gerak parabola: materi, simulasi, contoh soal, kuis, serta dasbor guru dan admin.

- `client/` React 19 + Vite
- `server/` Express + mysql2 (REST, JWT)
- `shared/physics/` rumus fisika murni, punya uji unit sendiri

## Screenshot

<table>
<tr><td><img src="docs/screenshots/01-landing.png" alt="Beranda" width="100%"></td><td><img src="docs/screenshots/02-login.png" alt="Masuk" width="100%"></td><td><img src="docs/screenshots/03-daftar.png" alt="Daftar" width="100%"></td></tr>
<tr><td><img src="docs/screenshots/04-sim-glb.png" alt="Simulasi GLB" width="100%"></td><td><img src="docs/screenshots/05-sim-glbb.png" alt="Simulasi GLBB" width="100%"></td><td><img src="docs/screenshots/06-sim-parabola.png" alt="Simulasi parabola" width="100%"></td></tr>
<tr><td><img src="docs/screenshots/07-kuis.png" alt="Kuis" width="100%"></td><td><img src="docs/screenshots/08-hasil-kuis.png" alt="Hasil kuis" width="100%"></td><td><img src="docs/screenshots/09-progres.png" alt="Progres siswa" width="100%"></td></tr>
<tr><td><img src="docs/screenshots/10-dasbor-guru.png" alt="Dasbor guru" width="100%"></td><td><img src="docs/screenshots/11-dasbor-admin.png" alt="Dasbor admin" width="100%"></td><td></td></tr>
</table>

## ERD

<img src="docs/diagram/erd.svg" alt="ERD">

## Flowchart

<table>
<tr><th>Siswa</th><th>Guru</th><th>Admin</th></tr>
<tr><td align="center"><img src="docs/diagram/flowchart-siswa.svg" alt="Flowchart siswa" width="100%"></td><td align="center"><img src="docs/diagram/flowchart-guru.svg" alt="Flowchart guru" width="100%"></td><td align="center"><img src="docs/diagram/flowchart-admin.svg" alt="Flowchart admin" width="100%"></td></tr>
</table>

## Sitemap

<img src="docs/diagram/sitemap.svg" alt="Sitemap">

## Prasyarat

- Node.js 20 atau lebih baru
- XAMPP (dipakai untuk basis datanya)

**Catatan:** "MySQL" di XAMPP sebenarnya adalah **MariaDB 10.4**, bukan MySQL 8. Skema dan kueri di proyek ini ditulis agar jalan di MariaDB 10.4; bila menambah SQL, hindari fitur khusus MySQL 8 (mis. `JSON_TABLE`) dan ingat kolom JSON disimpan sebagai `LONGTEXT`. Docker tidak diperlukan untuk pengembangan.

## Menjalankan pertama kali

1. Buka **XAMPP Control Panel**, klik **Start** di baris **MySQL** (Apache tidak perlu). Tunggu sampai namanya berlatar hijau dan port 3306 muncul.
2. Pasang dependensi: `npm install`
3. Salin `.env.example` menjadi `.env`. Bawaannya cocok dengan XAMPP (user `root`, tanpa kata sandi). Ganti `JWT_SECRET` dengan teks acak.
4. Cek koneksi basis data: `npm run db:up`
5. Buat tabel dan isi data contoh: `npm run db:migrate`

   > Perintah ini **menghapus semua tabel di database `glb` lalu mengisinya lagi dengan data contoh.** Kalau sudah ada data yang ingin disimpan, jalankan `npm run db:backup` dulu.
6. Jalankan aplikasinya: `npm run dev`

| Layanan | Alamat |
|---|---|
| Aplikasi | http://localhost:5173 |
| API | http://localhost:3000/api |
| Kotak surat maildev (email verifikasi & reset sandi) | http://localhost:1080 |

## Perintah pengembangan

| Perintah | Fungsi |
|---|---|
| `npm run dev` | server + client + maildev sekaligus |
| `npm run dev -w server` | server saja |
| `npm run dev -w client` | client saja |
| `npm run mail` | maildev saja (SMTP 1025, web 1080) |
| `npm run build -w client` | build statis client ke `client/dist` |

Email tidak benar-benar terkirim saat pengembangan. Setelah mendaftar atau meminta reset sandi, buka http://localhost:1080 dan klik tautan di email yang masuk.

## Akun demo

Kata sandi semuanya `Password123`, sudah terverifikasi.

| Peran | Email |
|---|---|
| Admin | `admin@glb.test` |
| Guru | `guru@glb.test` |
| Siswa | `siswa@glb.test` |

Akun ini hanya untuk pengembangan. Jangan dipakai di server yang bisa diakses orang lain.

## Skenario demo

1. **Tamu**: buka Materi GLBB, lalu Simulasi GLBB; isi nilai (desimal boleh memakai koma) dan jalankan.
2. **Siswa**: masuk, kerjakan kuis, kumpulkan, lihat pembahasan dan halaman Progres Saya.
3. **Guru**: masuk, buat kelas, bagikan kode 6 karakternya; siswa bergabung dari Progres Saya; guru membuka rekap dan mengekspor Excel.
4. **Admin**: masuk, buat akun guru, ubah peran atau nonaktifkan pengguna, lihat log aktivitas.
5. **Hapus akun**: masuk, buka Kebijakan Privasi (tautan di footer), isi kata sandi, klik Hapus akun saya.

Hasil uji 17 Des 2026: `npm test` untuk server hijau, dan alur di atas pada tingkat API (tamu membaca materi & contoh; siswa kuis sampai riwayat; guru kelas, rekap, ekspor; admin daftar pengguna & log; hapus akun) lulus terhadap database sementara.

## Pengujian

```sh
npm test                  # semua: fisika, server, client
npm test -w @glb/physics
npm test -w server        # butuh MySQL XAMPP menyala; memakai database glb_test
npm test -w client
```

## Cadangan & pemulihan

MySQL XAMPP harus menyala. Skrip memakai `C:/xampp/mysql/bin/mysqldump.exe` dan `mysql.exe`; bila XAMPP ada di tempat lain, set `MYSQLDUMP_BIN` dan `MYSQL_BIN`.

```sh
npm run db:backup                                           # -> backups/glb-YYYYMMDD-HHmmss.sql
npm run db:restore -- backups/glb-20261217-210000.sql --yes  # menimpa tabel di database glb
```

- Nama berkas memuat tanggal dan jam, jadi cadangan lama tidak tertimpa.
- Pemulihan **menimpa** isi tabel dengan isi berkas cadangan. Tanpa `--yes` perintah hanya menampilkan database dan berkas tujuan lalu berhenti. Dengan `--yes`, isi database saat ini dicadangkan dulu ke `backups/pre-restore-YYYYMMDD-HHmmss.sql`; bila cadangan itu gagal, pemulihan dibatalkan.
- Berkas unggahan guru ada di `server/uploads/` dan tidak termasuk dump; salin folder itu terpisah.
- Folder `backups/` berisi data pribadi siswa dan tidak di-commit ke git. Simpan di tempat aman dan hapus cadangan lama secara berkala.

### Cadangan harian otomatis

Kedua cara di bawah adalah **contoh yang belum diuji**; sesuaikan dan coba dulu di mesinmu.

Windows (Task Scheduler): simpan dua baris ini sebagai `backup-harian.cmd` di folder proyek (`%~dp0` otomatis menjadi folder itu, jadi path tidak perlu ditulis):

```bat
@cd /d "%~dp0"
@call npm run db:backup
```

Klik dua kali berkas itu untuk mencobanya. Kalau berhasil, buka **Task Scheduler > Create Basic Task**, pilih **Daily** pukul 21.00, **Start a program**, lalu **Browse** ke `backup-harian.cmd`.

Linux (`crontab -e`):

```cron
0 21 * * * cd /path/ke/proyek && npm run db:backup
```

## Image Docker (opsional)

Tersedia Dockerfile untuk deploy (tanpa docker-compose; basis data disediakan terpisah). Keduanya di-build dari akar repo. Belum diuji di laptop pengembangan karena Docker tidak terpasang.

```sh
docker build -f server/Dockerfile -t labgerak-server .
docker build -f client/Dockerfile -t labgerak-client .
docker run --env-file .env.production -p 3000:3000 -v labgerak-uploads:/app/server/uploads labgerak-server
docker run -e API_UPSTREAM=http://<alamat-server>:3000 -p 8080:80 labgerak-client
```
