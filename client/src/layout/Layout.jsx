import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/auth/AuthContext.jsx'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function links(user) {
  const l = [
    ['/', 'Beranda'],
    ['/materi/glb', 'Materi GLB'],
    ['/materi/glbb', 'Materi GLBB'],
    ['/materi/parabola', 'Materi Parabola'],
    ['/simulasi/glb', 'Simulasi'],
    ['/contoh/glb', 'Contoh'],
  ]
  if (user?.role === 'siswa') l.push(['/kuis', 'Kuis'], ['/progres', 'Progres Saya'])
  if (user?.role === 'guru') l.push(['/guru', 'Dasbor Guru'])
  if (user?.role === 'admin') l.push(['/admin', 'Dasbor Admin'])
  return l
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const close = () => setOpen(false)
  const item = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium hover:bg-muted ${focus} ${isActive ? 'bg-muted underline underline-offset-4' : ''}`

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:outline-2 focus:outline-ring"
      >
        Lewati ke konten utama
      </a>
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
          <Link to="/" onClick={close} className={`rounded-md px-1 text-lg font-bold ${focus}`}>
            Lab Gerak
          </Link>
          <Button
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-expanded={open}
            aria-controls="menu-utama"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
          <nav
            id="menu-utama"
            aria-label="Menu utama"
            className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-12 z-40 flex-col gap-1 border-b bg-background p-3 md:static md:flex md:flex-row md:flex-wrap md:items-center md:border-0 md:bg-transparent md:p-0`}
          >
            {links(user).map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={close} className={item}>
                {label}
              </NavLink>
            ))}
            {user ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  logout()
                  close()
                  navigate('/')
                }}
              >
                Keluar
              </Button>
            ) : (
              <>
                <NavLink to="/login" onClick={close} className={item}>Masuk</NavLink>
                <NavLink to="/daftar" onClick={close} className={item}>Daftar</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none">
        <Outlet />
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-4 px-4 py-4 text-sm">
          <Link to="/privasi" className={`rounded underline ${focus}`}>Kebijakan Privasi</Link>
          <Link to="/syarat" className={`rounded underline ${focus}`}>Syarat &amp; Ketentuan</Link>
        </div>
      </footer>
    </div>
  )
}
