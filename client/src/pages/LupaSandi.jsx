import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/api.js'
import { AuthForm, AuthShell, Field, linkClass } from '@/auth/AuthShell.jsx'

export default function LupaSandi() {
  const [done, setDone] = useState(false)
  async function onSubmit(body) {
    await api('/auth/forgot', { method: 'POST', body })
    setDone(true)
  }
  return (
    <AuthShell
      title="Lupa kata sandi"
      desc={done ? null : 'Tulis email akunmu, nanti kami kirim tautan buat bikin kata sandi baru.'}
      footer={<Link to="/login" className={linkClass}>Kembali ke halaman masuk</Link>}
    >
      {done ? (
        <p role="status">Kalau email itu terdaftar, tautan atur ulang sudah kami kirim (berlaku 60 menit). Cek kotak masuk atau folder spam.</p>
      ) : (
        <AuthForm submit="Kirim tautan" onSubmit={onSubmit}>
          {() => <Field name="email" label="Email" type="email" autoComplete="username" placeholder="nama@sekolah.id" />}
        </AuthForm>
      )}
    </AuthShell>
  )
}
