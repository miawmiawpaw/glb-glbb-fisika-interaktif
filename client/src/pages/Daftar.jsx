import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/api.js'
import { AuthForm, AuthShell, Field, FieldError, linkClass } from '@/auth/AuthShell.jsx'

export default function Daftar() {
  const [done, setDone] = useState(false)
  async function onSubmit({ guardianConsent, ...body }) {
    await api('/auth/register', { method: 'POST', body: { ...body, guardianConsent: guardianConsent === 'on' } })
    setDone(true)
  }
  if (done) {
    return (
      <AuthShell title="Cek emailmu" footer={<Link to="/login" className={linkClass}>Ke halaman masuk</Link>}>
        <p role="status">Akunmu sudah dibuat. Kami kirim tautan verifikasi ke emailmu (berlaku 60 menit). Klik tautan itu dulu sebelum masuk, dan cek folder spam kalau belum kelihatan.</p>
      </AuthShell>
    )
  }
  return (
    <AuthShell
      title="Daftar"
      desc="Bikin akun siswa buat ngerjain kuis dan nyimpen progres belajarmu."
      footer={<>Sudah punya akun? <Link to="/login" className={linkClass}>Masuk</Link></>}
    >
      <AuthForm submit="Daftar" onSubmit={onSubmit} noValidate>
        {(f) => (
          <>
            <Field name="name" label="Nama" error={f.name} autoComplete="name" />
            <Field name="email" label="Email" type="email" error={f.email} autoComplete="username" placeholder="nama@sekolah.id" />
            <Field name="password" label="Kata sandi" type="password" error={f.password} hint="Minimal 8 karakter." autoComplete="new-password" />
            <div className="space-y-1.5">
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" name="guardianConsent" className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" aria-invalid={f.guardianConsent ? true : undefined} aria-describedby={f.guardianConsent ? 'guardianConsent-error' : undefined} />
                <span>Orang tua/waliku setuju aku memakai Lab Gerak dan datanya diproses sesuai <Link to="/privasi" target="_blank" rel="noopener" className={linkClass}>Kebijakan Privasi</Link>.</span>
              </label>
              <FieldError id="guardianConsent-error">{f.guardianConsent}</FieldError>
            </div>
          </>
        )}
      </AuthForm>
    </AuthShell>
  )
}
