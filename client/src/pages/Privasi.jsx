import { useState } from 'react'
import { api } from '@/api.js'
import { useAuth } from '@/auth/AuthContext.jsx'
import { AuthForm, Field } from '@/auth/AuthShell.jsx'
import { h1 } from '@/content/shared.jsx'

const h2 = 'text-lg font-bold text-primary'
const list = 'list-disc space-y-1.5 pl-5'

function HapusAkun() {
  const { user, logout } = useAuth()
  const [done, setDone] = useState(false)
  async function onSubmit(body) {
    await api('/auth/me', { method: 'DELETE', body })
    logout()
    setDone(true)
  }
  if (done) return <p role="status" className="font-medium text-success">Akun dan data pribadimu sudah dihapus.</p>
  if (!user) return null
  return (
    <section aria-labelledby="hapus-akun" className="space-y-4 rounded-xl border p-5">
      <h2 id="hapus-akun" className={h2}>Hapus akun</h2>
      <p>Akun, progres belajar, jawaban dan nilai kuis, serta keanggotaan kelasmu akan dihapus permanen dan tidak bisa dikembalikan. Masukkan kata sandimu untuk konfirmasi.</p>
      <AuthForm submit="Hapus akun saya" onSubmit={onSubmit} noValidate>
        {(f) => <Field name="password" label="Kata sandi" type="password" error={f.password} autoComplete="current-password" />}
      </AuthForm>
    </section>
  )
}

export default function Privasi() {
  return (
    <article className="mx-auto max-w-xl space-y-6 leading-relaxed">
      <div>
        <h1 className={h1}>Kebijakan Privasi</h1>
        <p className="mt-2 text-muted-foreground">Kebijakan ini mengikuti Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).</p>
      </div>
      <section className="space-y-2">
        <h2 className={h2}>Data yang kami kumpulkan</h2>
        <ul className={list}>
          <li>Nama dan alamat email saat kamu mendaftar, serta pernyataan persetujuan orang tua/wali.</li>
          <li>Kata sandi, yang disimpan hanya dalam bentuk hash bcrypt.</li>
          <li>Kelas yang kamu ikuti.</li>
          <li>Hasil belajar: progres materi, jawaban kuis, dan nilai.</li>
          <li>Catatan aktivitas keamanan, seperti waktu masuk ke akun.</li>
        </ul>
        <p>Kamu bisa membaca materi dan memakai simulasi tanpa akun. Kami tidak memasang iklan atau pelacak pihak ketiga.</p>
      </section>
      <section className="space-y-2">
        <h2 className={h2}>Untuk apa data dipakai</h2>
        <ul className={list}>
          <li>Menjalankan akunmu: masuk, verifikasi email, dan atur ulang kata sandi.</li>
          <li>Menampilkan progres dan nilaimu kepadamu.</li>
          <li>Menyusun rekap nilai untuk guru pemilik kelas yang kamu ikuti (termasuk nama dan emailmu).</li>
          <li>Membantu admin menjaga keamanan aplikasi.</li>
        </ul>
        <p>Data tidak dijual dan tidak dibagikan ke pihak lain.</p>
      </section>
      <section className="space-y-2">
        <h2 className={h2}>Pengguna di bawah umur</h2>
        <p>Aplikasi ini ditujukan untuk siswa SMA. Data anak diproses dengan persetujuan orang tua/wali (Pasal 25 UU PDP), yang dinyatakan saat pendaftaran.</p>
      </section>
      <section className="space-y-2">
        <h2 className={h2}>Hak kamu</h2>
        <p>Kamu berhak mengakses, memperbaiki, dan menghapus data pribadimu, serta menarik persetujuan. Akun bisa kamu hapus sendiri dari halaman ini setelah masuk. Untuk permintaan lain, hubungi guru atau admin sekolahmu.</p>
        <p>Salinan data dalam cadangan basis data yang dibuat sebelum akun dihapus baru hilang ketika berkas cadangan itu dihapus oleh pengelola.</p>
      </section>
      <HapusAkun />
    </article>
  )
}
