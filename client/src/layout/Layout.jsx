import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/auth/AuthContext.jsx'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const materi = [['/materi/glb', 'GLB'], ['/materi/glbb', 'GLBB'], ['/materi/parabola', 'Parabola']]

const linkClass = (isActive) =>
  `relative flex min-h-11 items-center rounded-full px-3 py-2 text-sm font-medium lg:px-2 xl:px-3 lg:min-h-9 lg:pointer-coarse:min-h-11 transition-[color,background-color,scale] duration-200 motion-safe:active:scale-[0.97] after:pointer-events-none after:absolute after:inset-x-4 after:bottom-1 after:h-0.5 after:rounded-full after:bg-primary after:transition-[scale] after:duration-300 after:ease-out ${focus} ${
    isActive ? 'bg-accent text-primary font-semibold after:scale-x-100' : 'text-muted-foreground after:scale-x-0 hover:bg-muted hover:text-foreground hover:after:scale-x-100 active:bg-muted'
  }`
const item = ({ isActive }) => linkClass(isActive)

// Pola disclosure: tombol + daftar link. Di mobile terbuka di tempat, di desktop jadi panel melayang.
function MateriMenu({ onNavigate }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const button = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e) => !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  return (
    <div
      ref={ref}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        e.stopPropagation() // Escape pertama menutup submenu, bukan menu mobile
        setOpen(false)
        button.current.focus()
      }}
      onBlur={(e) => e.relatedTarget && !ref.current.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="menu-materi"
        onClick={() => setOpen(!open)}
        className={`${linkClass(pathname.startsWith('/materi/'))} w-full justify-between gap-1`}
      >
        Materi
        <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <ul
        id="menu-materi"
        hidden={!open}
        className="mt-1 origin-top space-y-1 pl-3 transition-[opacity,translate,scale,display] transition-discrete duration-200 ease-out starting:-translate-y-1 starting:scale-95 starting:opacity-0 [&[hidden]]:-translate-y-1 [&[hidden]]:scale-95 [&[hidden]]:opacity-0 lg:absolute lg:top-full lg:left-0 lg:z-50 lg:min-w-44 lg:rounded-3xl lg:border lg:bg-popover lg:p-1.5 lg:shadow-lg"
      >
        {materi.map(([to, label]) => (
          <li key={to}>
            <NavLink to={to} onClick={() => { setOpen(false); onNavigate() }} className={item}>{label}</NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

function links(user) {
  const l = [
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
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 8)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])
  const toggleRef = useRef(null)
  const navigate = useNavigate()
  const mainRef = useRef(null)
  const { pathname } = useLocation()
  const lastPath = useRef(pathname)
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    setOpen(false)
    // Halaman yang sudah memfokuskan isinya sendiri tidak diganggu.
    if (!mainRef.current.contains(document.activeElement)) mainRef.current.focus({ preventScroll: true })
  }, [pathname])
  const close = () => setOpen(false)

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
      <header className={`sticky top-0 z-40 border-b backdrop-blur transition-[background-color,border-color,box-shadow] duration-300 ${scrolled ? 'bg-background/95 shadow-md shadow-primary/10 supports-[backdrop-filter]:bg-background/85' : 'border-transparent bg-background shadow-none'}`}>
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          <Link to="/" onClick={close} className={`flex min-h-11 items-center gap-2.5 rounded-lg pr-1 ${focus}`}>
            <LogoMark />
            <span className="font-heading text-xl font-bold tracking-tight text-primary">Lab Gerak</span>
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
            <span aria-hidden="true" className="relative block size-4 *:absolute *:inset-0 *:transition-[opacity,rotate,scale] *:duration-300">
              <Menu className={open ? 'scale-50 rotate-90 opacity-0' : ''} />
              <X className={open ? '' : 'scale-50 -rotate-90 opacity-0'} />
            </span>
          </Button>
          <nav
            id="menu-utama"
            aria-label="Menu utama"
            className={`${open ? 'flex max-lg:*:animate-in max-lg:*:fade-in max-lg:*:slide-in-from-top-2 max-lg:*:fill-mode-both max-lg:[&>:nth-child(2)]:[animation-delay:40ms] max-lg:[&>:nth-child(3)]:[animation-delay:80ms] max-lg:[&>:nth-child(4)]:[animation-delay:120ms] max-lg:[&>:nth-child(n+5)]:[animation-delay:160ms]' : 'hidden max-lg:-translate-y-2 max-lg:opacity-0'} max-lg:transition-[opacity,translate,display] max-lg:transition-discrete max-lg:duration-200 max-lg:starting:-translate-y-2 max-lg:starting:opacity-0 absolute left-0 right-0 top-full z-40 flex-col gap-1 border-b bg-background p-3 shadow-lg lg:static lg:flex lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
          >
            <NavLink to="/" end onClick={close} className={item}>Beranda</NavLink>
            <MateriMenu onNavigate={close} />
            {links(user).map(([to, label]) => (
              <NavLink key={to} to={to} onClick={close} className={item}>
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
      <footer className="border-t bg-tint-blue">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <LogoMark className="size-5" />
            Lab Gerak — belajar GLB &amp; GLBB untuk SMA
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/panduan" className={`inline-flex min-h-11 items-center rounded underline underline-offset-4 hover:text-foreground ${focus}`}>Panduan</Link>
            <Link to="/privasi" className={`inline-flex min-h-11 items-center rounded underline underline-offset-4 hover:text-foreground ${focus}`}>Kebijakan Privasi</Link>
            <Link to="/syarat" className={`inline-flex min-h-11 items-center rounded underline underline-offset-4 hover:text-foreground ${focus}`}>Syarat &amp; Ketentuan</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
