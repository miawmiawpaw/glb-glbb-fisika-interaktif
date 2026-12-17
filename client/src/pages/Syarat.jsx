import { Link } from 'react-router-dom'
import { linkClass } from '@/auth/AuthShell.jsx'
import { h1 } from '@/content/shared.jsx'

const sections = [
  ['Tentang layanan', 'Lab Gerak adalah media belajar Gerak Lurus Beraturan (GLB), Gerak Lurus Berubah Beraturan (GLBB), dan gerak parabola untuk siswa SMA. Simulasi memakai model ideal (misalnya tanpa hambatan udara), jadi hasilnya untuk belajar, bukan untuk keperluan teknis.'],
  ['Akun', 'Daftar dengan nama dan email yang benar, dengan persetujuan orang tua/wali. Jaga kerahasiaan kata sandimu dan jangan memakai akun orang lain.'],
  ['Kuis dan nilai', 'Kerjakan kuis dengan jujur. Jawaban dinilai otomatis di server, termasuk ketika waktu habis. Nilai dapat dilihat oleh guru pemilik kelas yang kamu ikuti.'],
  ['Konten guru', 'Guru bertanggung jawab atas materi, soal, dan media yang diunggah, termasuk hak untuk memakainya. Konten yang melanggar hukum atau tidak pantas untuk siswa dapat dihapus.'],
  ['Penghentian', 'Admin dapat menonaktifkan akun yang menyalahgunakan aplikasi. Kamu dapat berhenti kapan saja dengan menghapus akunmu.'],
]

export default function Syarat() {
  return (
    <article className="mx-auto max-w-xl space-y-6 leading-relaxed">
      <h1 className={h1}>Syarat &amp; Ketentuan</h1>
      {sections.map(([title, text]) => (
        <section key={title} className="space-y-2">
          <h2 className="text-lg font-bold text-primary">{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <p>Cara kami memproses data pribadi dijelaskan di <Link to="/privasi" className={linkClass}>Kebijakan Privasi</Link>.</p>
    </article>
  )
}
