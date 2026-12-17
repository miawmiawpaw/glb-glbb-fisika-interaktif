# PRD — Pembelajaran Interaktif Fisika GLB & GLBB

| | |
|---|---|
| Versi | 1.0 (17 Desember 2026) |
| Acuan | `SRS Pembelajaran Interaktif Fisika GLB dan GLBB.pdf` v1.0 (selanjutnya "SRS") |
| Konteks | Tugas mata kuliah RPLM |
| Deadline | **18 Desember 2026, 23:59** |
| Target | Semua fitur SRS jalan di laptop (localhost), dikerjakan bertahap (Tahap 0–5) |

---

## 1. Latar Belakang & Tujuan

Siswa SMA sering hafal rumus GLB/GLBB tetapi tidak melihat hubungan antara rumus, gerak benda, dan grafik. Mereka juga sering tertukar antara kecepatan tetap dan percepatan tetap, serta antara jarak dan perpindahan. Produk ini adalah aplikasi web yang menampilkan ketiganya bersamaan: angka yang dimasukkan, animasi benda, dan grafik x–t serta v–t yang bergerak serentak. Siswa juga mendapat umpan balik langsung lewat kuis, dan guru mendapat rekap hasil belajar.

**Kenapa sekarang:** ini adalah tugas kuliah yang dinilai berdasarkan **kesesuaian dengan SRS**. Karena itu, stack dan REQ di SRS wajib dipenuhi dan tidak ada fitur yang dipotong.

### Ukuran keberhasilan (untuk pengumpulan)
1. Seluruh REQ prioritas **Tinggi** dan **Sedang** di SRS Bab 4 dapat didemokan di localhost.
2. Modul fisika lulus **10 data uji acuan** (SRS 6.2) dengan selisih ≤ 0,01 lewat unit test otomatis.
3. Demo lengkap dari awal sampai akhir berhasil tanpa error di konsol: Tamu → Siswa (daftar, verifikasi, kuis) → Guru (materi, soal, kelas, rekap Excel) → Admin (peran, log).
4. Stack sesuai SRS 2.5: React, p5.js, Node.js + Express, MySQL, REST JSON, JWT.

### Non-goals (sesuai SRS 1.4)
- Hambatan udara, gaya gesek, dan gerak melingkar.
- Bahasa selain Indonesia.
- Aplikasi native atau yang perlu diinstal.
- Deploy online untuk pengumpulan. Aplikasi cukup *siap deploy*.

### Anti-goals (gagal walaupun aplikasinya jalan)
- Rumus atau hasil perhitungan salah. Ini aplikasi belajar fisika, jadi kesalahan konsep lebih fatal daripada fitur yang kurang.
- Kunci jawaban bocor ke browser sebelum kuis dikirim (SRS 5.3).
- Siswa bisa melihat nilai siswa lain.
- Tahap akhir dikerjakan dengan mengorbankan inti belajar sehingga materi dan simulasi rusak.

---

## 2. Pengguna

| Peran | Kebutuhan utama | Cara mendapat akun |
|---|---|---|
| Tamu | Membuka materi, contoh, dan simulasi | Tanpa akun |
| Siswa (SMA kelas X) | Belajar, mengerjakan kuis, melihat progres | Daftar sendiri + verifikasi email |
| Guru | Menyusun materi dan soal, mengelola kelas, melihat rekap | Dibuat oleh Admin |
| Admin | Mengelola akun, peran, dan log | Seed awal |

---

## 3. Lingkup — semua fitur SRS

| Kode | Fitur | Prioritas SRS | Tahap |
|---|---|---|---|
| 4.1 | Registrasi & Login | Tinggi | 2 |
| 4.2 | Materi Pembelajaran Interaktif | Tinggi | 1 |
| 4.3 | Simulasi & Kalkulator GLB | Tinggi | 1 |
| 4.4 | Simulasi & Kalkulator GLBB | Tinggi | 1 |
| 4.5 | Simulasi Gerak Parabola | Sedang | 4 |
| 4.6 | Contoh Kehidupan Sehari-hari | Sedang | 1 |
| 4.7 | Kuis & Evaluasi | Tinggi | 2 |
| 4.8 | Pengelolaan Materi & Bank Soal | Tinggi | 3 |
| 4.9 | Kelas, Nilai, Progres | Sedang | 3 |
| 4.10 | Pengelolaan Pengguna | Sedang | 4 |

Rincian REQ tetap mengacu ke SRS. PRD ini tidak mengulanginya.

---

## 4. Tahapan & Kriteria Selesai

Urutan tahap ini **dikunci**. Jika waktu habis, yang belum selesai adalah tahap paling akhir. Setiap tahap harus meninggalkan aplikasi yang bisa didemokan.

### Tahap 0 — Fondasi
- Monorepo: `client/` (Vite + React), `server/` (Express), `shared/physics/` (modul fisika murni tanpa UI, sesuai SRS 2.5).
- `docker-compose.yml`: MySQL 8 + Mailpit. Skema database dan seed (admin, guru demo, siswa demo, materi awal, soal awal).
- Unit test modul fisika untuk 10 data uji acuan.
- **Selesai jika:** `npm test` hijau untuk ke-10 kasus, dan client serta server bisa dijalankan dengan satu perintah.

### Tahap 1 — Inti belajar (bisa diakses Tamu)
- Materi GLB, GLBB, dan Parabola (konten parabola boleh menyusul di Tahap 4), dengan teks, gambar, animasi, audio, dan video. Media memakai kendali dan tidak berputar otomatis dengan suara.
- Simulasi GLB dan GLBB (p5.js): form input dengan validasi rentang, tombol Jalankan/Jeda/Ulangi, grafik x–t dan v–t serentak, langkah perhitungan, konversi km/jam, animasi dipercepat jika > 5 detik, penanda v = 0, mode pengereman, dan perbandingan GLB vs GLBB.
- Contoh sehari-hari: eskalator, kereta, motor, mangga jatuh. Penyelesaian tampil saat diminta, dan tombol "Coba di Simulasi" mengisi nilai otomatis.
- **Selesai jika:** REQ 4.2.x, 4.3.x, 4.4.x, dan 4.6.x dapat didemokan tanpa login. Penyimpanan "bagian terakhir dibuka" (REQ-4.2.6) baru menyusul di Tahap 2.

### Tahap 2 — Akun & Kuis
- Registrasi, verifikasi email (Mailpit), login dengan JWT, reset kata sandi (tautan berlaku 60 menit), penguncian 15 menit setelah 5 kali gagal, dan kata sandi di-hash dengan bcrypt.
- Kuis: pilihan ganda dan isian angka (toleransi bawaan 1%, menerima koma maupun titik), penilaian di server dengan skala 0–100, autosave, kirim otomatis saat waktu habis, pembahasan setelah dikirim, acak soal jika diaktifkan, 3 kesempatan, dan nilai tertinggi yang dicatat.
- Progres materi dan "Progres Saya".
- **Selesai jika:** REQ 4.1.x dan 4.7.x terpenuhi, dan kunci jawaban terbukti tidak ada di respons API sebelum kuis dikirim.

### Tahap 3 — Guru
- CMS materi: tambah, ubah, hapus, draf, pratinjau, terbitkan. Unggah JPG/PNG/MP3/MP4 maksimal 50 MB.
- Bank soal dengan kunci dan pembahasan wajib. Pengaturan kuis: waktu, jumlah kesempatan, ketuntasan. Soal lama di-*soft delete* atau diberi versi agar nilai lama tetap utuh.
- Kelas dengan kode unik (bisa dinonaktifkan), siswa bergabung lewat kode. Rekap berisi rata-rata, nilai tertinggi, nilai terendah, persentase ketuntasan, dan soal yang paling banyak salah. Rekap bisa diekspor ke Excel (`.xlsx`).
- **Selesai jika:** REQ 4.8.x dan 4.9.x terpenuhi, dan hanya guru pemilik kelas yang bisa membuka rekap kelas itu.

### Tahap 4 — Admin & Pengayaan
- Admin: cari pengguna, buat akun guru, ubah peran, nonaktifkan akun (admin aktif terakhir tidak bisa dinonaktifkan), log aktivitas (login, perubahan peran, penghapusan konten).
- Simulasi Gerak Parabola: validasi, lintasan dengan skala x dan y yang sama, komponen vx/vy, tabel hasil. Ditambah contoh tendangan bola dan bola jatuh dari meja.
- **Selesai jika:** REQ 4.10.x dan 4.5.x terpenuhi.

### Tahap 5 — Pengerasan
- Aksesibilitas: navigasi dengan keyboard, teks alternatif, label pada grafik (warna bukan satu-satunya pembeda), takarir video, tidak ada kedip lebih dari 3 kali per detik.
- Responsif dari 360 sampai 1.920 px. Validasi di server untuk semua input (query terparameter, sanitasi HTML).
- Halaman Kebijakan Privasi dan Syarat & Ketentuan. Fitur hapus akun.
- Siap deploy: Dockerfile, `.env.example`, README berisi cara menjalankan dan skenario demo.
- **Selesai jika:** skenario demo end-to-end (ukuran keberhasilan #3) lulus.

---

## 5. Keputusan Teknis

| Hal | Keputusan | Alasan |
|---|---|---|
| Frontend | React (Vite) + React Router | Sesuai SRS. Vite paling cepat untuk disiapkan. |
| Simulasi & grafik | p5.js (mode instance di dalam komponen React) | Sesuai SRS 3.3 |
| Backend | Node.js LTS + Express, REST JSON, JWT | Sesuai SRS |
| Database | MySQL 8 lewat `mysql2` dengan query terparameter dan file migrasi SQL | Sesuai SRS, tanpa ORM supaya penyiapan cepat |
| Email | Nodemailer → **Mailpit** (lokal) | Pengumpulan cukup di laptop, tautan verifikasi terlihat saat demo |
| Excel | `exceljs` | REQ-4.9.5 |
| Upload | `multer`, disimpan di disk lokal `server/uploads/` | Localhost |
| Test | Vitest untuk modul fisika dan logika penilaian | SRS 5.4: unit test untuk data uji |
| Infrastruktur lokal | `docker-compose` (MySQL + Mailpit) | Satu perintah untuk menjalankan |

### Pendekatan yang dipertimbangkan
1. **Full-stack sesuai SRS, dikerjakan bertahap (dipilih).** Memenuhi kriteria penilaian, yaitu kesesuaian dengan SRS. Risikonya waktu yang sangat sempit, dan risiko itu ditekan dengan urutan tahap yang dikunci.
2. **Frontend saja dengan localStorage.** Jauh lebih cepat, tapi melanggar SRS (penilaian di server, peran guru/admin), sehingga ditolak.
3. **Memotong fitur ke MVP.** Ditolak oleh pemilik proyek.

### Keputusan atas Lampiran C SRS
| # | Hal | Keputusan PRD |
|---|---|---|
| 1 | Jenjang | SMA kelas X (nilai bawaan SRS) |
| 2 | Nilai g | 9,8 m/s² |
| 3 | Ketuntasan, kesempatan, pencatatan nilai | 75, 3 kali, nilai tertinggi (bisa diubah guru) |
| 4 | Pengguna bersamaan | 100. Tidak diuji beban untuk pengumpulan (localhost). |
| 5 | Hosting & email | Localhost + Mailpit. Hosting produksi masih **terbuka**. |
| 6 | Persetujuan orang tua/wali | **Terbuka.** Untuk v1, cukup centang persetujuan wali saat registrasi siswa. |
| 7 | Ahli materi/media | **Terbuka.** Ditentukan oleh tim/dosen. |

---

## 6. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Waktu sekitar 1,5 hari untuk semua tahap | Tahap 4–5 tidak selesai | Urutan dikunci, pekerjaan diparalelkan (frontend / backend / konten), CMS memakai form sederhana |
| Docker tidak tersedia di laptop | MySQL atau Mailpit tidak jalan | Pakai MySQL terinstal langsung + Ethereal sebagai cadangan email |
| Aset media (audio/video) belum ada | REQ-4.2.3 tidak terpenuhi | Pakai aset berlisensi bebas atau animasi p5 + narasi TTS, dicatat sumbernya |
| Rumus salah | Gagal secara konsep | Modul fisika ditulis lebih dulu dengan test terhadap data uji SRS |

---

## 7. Diserahkan ke Pembuat
Detail berikut diputuskan pembuat selama tetap mengikuti SRS: desain visual, struktur komponen, skema tabel detail, isi teks materi dan soal awal (sekitar 10 soal per topik), dan format log.
