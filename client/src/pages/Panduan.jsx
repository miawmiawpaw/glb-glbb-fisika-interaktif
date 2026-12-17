import { Link } from 'react-router-dom'
import { h1 } from '@/content/shared.jsx'
import { linkClass } from '@/auth/AuthShell.jsx'

const guides = [
  ['siswa', 'Panduan Siswa', [
    'Daftar di halaman Daftar dengan persetujuan orang tua atau wali, lalu buka tautan verifikasi yang dikirim ke emailmu. Lupa kata sandi? Pakai tautan "Lupa kata sandi" di halaman Masuk.',
    'Materi, Simulasi, dan Contoh bisa dibuka tanpa akun. Di Materi, pilih bagian di samping untuk berpindah. Di Contoh, tombol Coba di Simulasi membuka simulasi dengan angka yang sudah terisi.',
    'Di Simulasi, ubah angkanya (desimal boleh pakai koma), lalu tekan Jalankan. Jeda dan Ulangi ada di bar bawah. Grafik, tabel, dan langkah hitungan muncul setelah dijalankan.',
    'Kuis: pilih kuis, kerjakan sebelum waktu habis, lalu kumpulkan. Nilai dan pembahasan tiap soal muncul setelah itu. Jumlah percobaan dan nilai ketuntasan tertera di kartu kuis.',
    'Progres Saya menampilkan materi yang sudah selesai dan riwayat nilai. Masukkan kode 6 karakter dari gurumu di sana untuk bergabung ke kelas.',
    'Untuk menghapus akunmu, buka Kebijakan Privasi lewat footer.',
  ]],
  ['guru', 'Panduan Guru', [
    'Masuk dengan akun guru dari admin, lalu buka Dasbor Guru. Ada empat tab: Materi, Bank soal, Kuis, dan Kelas.',
    'Materi: buat, ubah, pratinjau, lalu terbitkan. Materi berstatus draf tidak terlihat siswa. Gambar, audio, dan video (dengan takarir) diunggah dari editor materi.',
    'Bank soal: tulis soal pilihan ganda atau isian angka beserta kunci dan pembahasan. Soal dan kuis hanya terlihat oleh guru pembuatnya.',
    'Kuis: pilih soal dari bank soalmu, atur waktu, jumlah percobaan, dan nilai ketuntasan, lalu kaitkan dengan kelas bila perlu.',
    'Kelas: buat kelas, lalu bagikan kode 6 karakternya ke siswa. Buka Rekap untuk melihat nilai tiap siswa, ringkasan per kuis, dan soal yang paling sering salah. Rekap bisa diunduh sebagai Excel dan hanya bisa dibuka guru pemilik kelas.',
  ]],
  ['admin', 'Panduan Admin', [
    'Masuk dengan akun admin, lalu buka Dasbor Admin. Tab Pengguna menampilkan semua akun; cari berdasarkan nama atau email.',
    'Buat akun guru lewat tombol Buat akun guru. Peran pengguna bisa diubah, dan akun yang menyalahgunakan aplikasi bisa dinonaktifkan. Akunmu sendiri tidak bisa diubah dari sini.',
    'Tab Log aktivitas mencatat masuk, perubahan peran, penghapusan konten, dan penonaktifan akun.',
    'Cadangan data dijalankan di server, bukan dari aplikasi: perintah npm run db:backup membuat berkas cadangan dan npm run db:restore memulihkannya. Jadwal harian lewat Task Scheduler dijelaskan di README proyek.',
  ]],
]

export default function Panduan() {
  return (
    <article className="mx-auto max-w-2xl space-y-10 leading-relaxed">
      <div className="space-y-3">
        <h1 className={h1}>Panduan</h1>
        <nav aria-label="Panduan per peran" className="flex flex-wrap gap-4">
          {guides.map(([id, title]) => <a key={id} href={`#${id}`} className={linkClass}>{title}</a>)}
        </nav>
      </div>
      {guides.map(([id, title, steps]) => (
        <section key={id} id={id} aria-labelledby={`h-${id}`} className="scroll-mt-24 space-y-3">
          <h2 id={`h-${id}`} className="text-primary">{title}</h2>
          <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-primary">
            {steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </section>
      ))}
      <p>Soal data pribadimu, baca <Link to="/privasi" className={linkClass}>Kebijakan Privasi</Link>.</p>
    </article>
  )
}
