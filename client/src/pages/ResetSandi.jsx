import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '@/api.js'
import { AuthForm, AuthShell, Field, linkClass } from '@/auth/AuthShell.jsx'
import { Button } from '@/components/ui/button'

export default function ResetSandi() {
  const token = useSearchParams()[0].get('token')
  const [done, setDone] = useState(false)
  async function onSubmit({ password }) {
    await api('/auth/reset', { method: 'POST', body: { token, password } })
    setDone(true)
  }
  return (
    <AuthShell
      title="Atur ulang kata sandi"
      footer={!done && <Link to="/lupa-sandi" className={linkClass}>Minta tautan baru</Link>}
    >
      {done ? (
        <>
          <p role="status" className="text-success">Kata sandi sudah diganti. Masuk pakai kata sandi barumu, ya.</p>
          <Button asChild size="lg" className="w-full"><Link to="/login">Ke halaman masuk</Link></Button>
        </>
      ) : !token ? (
        <p role="alert" className="text-destructive">Tautan tidak lengkap. Buka lagi tautan dari emailmu, atau minta tautan baru.</p>
      ) : (
        <AuthForm submit="Simpan kata sandi" onSubmit={onSubmit} noValidate>
          {(f) => <Field name="password" label="Kata sandi baru" type="password" error={f.password} hint="Minimal 8 karakter." autoComplete="new-password" />}
        </AuthForm>
      )}
    </AuthShell>
  )
}
