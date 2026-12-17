import { Link, useNavigate } from 'react-router-dom'
import { api } from '@/api.js'
import { useAuth } from '@/auth/AuthContext.jsx'
import { AuthForm, AuthShell, Field, linkClass } from '@/auth/AuthShell.jsx'

const home = { siswa: '/progres', guru: '/guru', admin: '/admin' }

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  async function onSubmit(body) {
    const { token, user } = await api('/auth/login', { method: 'POST', body })
    login(token, user)
    navigate(home[user.role] ?? '/', { replace: true })
  }
  return (
    <AuthShell
      title="Masuk"
      desc="Lanjutkan belajar GLB & GLBB dari terakhir kali."
      footer={<>Belum punya akun? <Link to="/daftar" className={linkClass}>Daftar dulu</Link></>}
    >
      <AuthForm submit="Masuk" onSubmit={onSubmit}>
        {() => (
          <>
            <Field name="email" label="Email" type="email" autoComplete="username" placeholder="nama@sekolah.id" />
            <Field name="password" label="Kata sandi" type="password" autoComplete="current-password" />
            <p className="text-right"><Link to="/lupa-sandi" className={linkClass}>Lupa kata sandi?</Link></p>
          </>
        )}
      </AuthForm>
    </AuthShell>
  )
}
