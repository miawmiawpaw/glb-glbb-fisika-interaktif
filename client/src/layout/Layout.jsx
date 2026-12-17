import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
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

// Tanda logo: lintasan dengan jejak benda (bintik makin rapat = melambat).
export function LogoMark({ className = 'size-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path d="M6 22h20" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="16" r="1.6" fill="#fff" fillOpacity=".45" />
      <circle cx="14" cy="16" r="1.9" fill="#fff" fillOpacity=".65" />
      <circle cx="23" cy="16" r="3.4" fill="var(--orange)" />
    </svg>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const toggleRef = useRef(null)
  const navigate = useNavigate()
  const mainRef = useRef(null)
  const { pathname } = useLocation()
  const lastPath = useRef(pathname)
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    // Halaman yang sudah memfokuskan isinya sendiri tidak diganggu.
    if (!mainRef.current.contains(document.activeElement)) mainRef.current.focus({ preventScroll: true })
  }, [pathname])
  const close = () => setOpen(false)
  const item = ({ isActive }) =>
    `flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium lg:px-2 xl:px-3 lg:min-h-9 lg:pointer-coarse:min-h-11 transition-colors ${focus} ${
      isActive ? 'bg-secondary text-primary font-semibold' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-background focus:px-3 focus:py-2 focus:outline-2 focus:outline-ring"
      >
        Lewati ke konten utama
      </a>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          <Link to="/" onClick={close} className={`flex min-h-11 items-center gap-2.5 rounded-lg pr-1 ${focus}`}>
            <LogoMark />
            <span className="text-lg font-extrabold tracking-tight text-primary">Lab Gerak</span>
          </Link>
          <Button
            ref={toggleRef}
            variant="outline"
            size="icon"
            className="lg:hidden"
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
            className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-full z-40 flex-col gap-1 border-b bg-background p-3 shadow-lg lg:static lg:flex lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
          >
            {links(user).map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={close} className={item}>
                {label}
              </NavLink>
            ))}
            <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border lg:block" />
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
                <Button asChild size="sm" className="mt-1 lg:mt-0 lg:ml-1">
                  <Link to="/daftar" onClick={close}>Daftar</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>
      <main ref={mainRef} id="konten" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none lg:py-8">
        <Outlet />
      </main>
      <footer className="border-t bg-muted/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <LogoMark className="size-5" />
            Lab Gerak — belajar GLB &amp; GLBB untuk SMA
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/privasi" className={`inline-flex min-h-11 items-center rounded underline underline-offset-4 hover:text-foreground ${focus}`}>Kebijakan Privasi</Link>
            <Link to="/syarat" className={`inline-flex min-h-11 items-center rounded underline underline-offset-4 hover:text-foreground ${focus}`}>Syarat &amp; Ketentuan</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
