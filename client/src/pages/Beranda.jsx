import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, ChevronDown, ListChecks, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/auth/AuthContext.jsx'
import HeroSim from '@/landing/HeroSim.jsx'
import { DWELL, SCRUB, scrollToSim } from '@/landing/progress.js'

const HEADER = 65 // h-16 + border di Layout
const T = 6
const ring = 'rounded-lg outline-none focus-visible:ring-3'
const enter = 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:[--tw-animation-duration:700ms] motion-safe:fill-mode-both'

function useMedia(query) {
  const [on, setOn] = useState(() => !!window.matchMedia?.(query).matches)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m?.addEventListener) return
    const sync = () => setOn(m.matches)
    m.addEventListener('change', sync)
    return () => m.removeEventListener('change', sync)
  }, [query])
  return on
}

function useScrollSim(ref, enabled) {
  const [state, setState] = useState({ t: 0, covered: true })
  useEffect(() => {
    if (!enabled) return
    let id = 0
    const update = () => {
      id = 0
      const next = scrollToSim(HEADER - ref.current.getBoundingClientRect().top, window.innerHeight - HEADER, T)
      setState((c) => (c.t === next.t && c.covered === next.covered ? c : next))
    }
    const onScroll = () => { id ||= requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref, enabled])
  return state
}

function Reveal({ as: Tag = 'section', children, instant, className = '', ...props }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(() => !window.IntersectionObserver)
  const shown = seen || instant
  useEffect(() => {
    if (shown) return
    const io = new IntersectionObserver((entries) => {
      // top < 0: sudah terlewat (lompat scroll), jangan biarkan tersembunyi.
      if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) setSeen(true)
    }, { threshold: 0.15 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [shown])
  return (
    <Tag ref={ref} data-shown={shown} className={`group/reveal ${className}`} {...props}>
      {children}
    </Tag>
  )
}

const rise = (i) => ({
  className: 'transition-[opacity,translate] duration-500 ease-out md:delay-(--delay) group-data-[shown=false]/reveal:translate-y-6 group-data-[shown=false]/reveal:opacity-0',
  style: { '--delay': `${i * 120}ms` },
})

// Dekorasi hero: lintasan parabola dengan jejak benda, buatan sendiri.
function Lintasan() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative mt-4 w-full max-w-6xl flex-1">
    <svg viewBox="0 70 1200 250" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full motion-safe:animate-in motion-safe:fade-in motion-safe:[--tw-animation-duration:1s]">
      <path d="M40 310Q600 -30 1090 190" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" strokeDasharray="2 12" strokeLinecap="round" />
      {[[0.06, 7], [0.2, 10], [0.36, 13], [0.64, 17], [0.82, 21]].map(([u, r]) => (
        <circle key={u} cx={(1 - u) ** 2 * 40 + 2 * u * (1 - u) * 600 + u * u * 1090} cy={(1 - u) ** 2 * 310 - 60 * u * (1 - u) + u * u * 190} r={r} fill="#fff" fillOpacity={0.08 + u * 0.18} />
      ))}
      <circle cx="1090" cy="190" r="56" fill="var(--orange)" fillOpacity=".18" />
      <circle cx="1090" cy="190" r="28" fill="var(--orange)" />
    </svg>
    </div>
  )
}

function steps(user) {
  return [
    [BookOpen, 'Baca materi', 'Konsep dan rumusnya, dijelasin pelan-pelan.', '/materi/glb', 'Buka materi'],
    [SlidersHorizontal, 'Coba simulasi', 'Ubah angkanya, lihat benda dan grafiknya ikut berubah.', '/simulasi/glb', 'Buka simulasi'],
    !user || user.role === 'siswa'
      ? [ListChecks, 'Kerjakan kuis', 'Cek seberapa paham kamu, lengkap dengan pembahasan.', '/kuis', 'Buka kuis']
      : [ListChecks, 'Kerjakan kuis', 'Siswa cek pemahamannya di sini. Kamu pantau dari dasbor.', `/${user.role}`, 'Buka dasbor'],
  ]
}

const cta = {
  siswa: ['/progres', 'Lihat progres saya'],
  guru: ['/guru', 'Buka dasbor guru'],
  admin: ['/admin', 'Buka dasbor admin'],
}

export default function Beranda() {
  const { user } = useAuth()
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  // Layar pendek (HP landscape) tidak cukup untuk simulasi yang di-pin: pakai alur biasa.
  const tall = useMedia('(min-height: 35rem)')
  const pin = !reduced && tall
  const track = useRef(null)
  const { t, covered } = useScrollSim(track, pin)
  const stage = `(100dvh - ${HEADER}px)`
  const [ctaTo, ctaLabel] = cta[user?.role] ?? ['/daftar', 'Daftar']

  const hero = (
    <div className={`isolate flex flex-col items-center justify-center bg-primary-deep px-2 py-10 text-center text-primary-foreground [border-image:radial-gradient(90%_120%_at_50%_0%,var(--primary),var(--primary-deep)_78%)_fill_0//0_100vw] [clip-path:inset(0_-100vmax)] ${pin ? 'absolute inset-x-0 top-0 z-10' : 'relative'}`}
      style={{ [pin ? 'height' : 'minHeight']: `calc(${stage})` }}>
      {/* pengganjal atas = ruang vektor di bawah, jadi teks tetap di tengah */}
      <div aria-hidden="true" className="flex-1" />
      <h1 className={`${enter} max-w-5xl text-[3.25rem]! leading-[0.98]! tracking-tight! sm:text-7xl! lg:text-[clamp(4.5rem,13dvh,7rem)]!`}>
        Geser angkanya, lihat geraknya.
      </h1>
      <p className={`${enter} mt-6 max-w-xl text-lg leading-relaxed text-pretty [animation-delay:120ms] md:text-xl`}>
        Lab Gerak itu tempat belajar fisika SMA: GLB, GLBB, dan gerak parabola.
        Baca materinya, mainin simulasinya, terus uji diri di kuis.
      </p>
      <a href="#coba" className={`${enter} mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-background px-7 py-2 font-semibold text-primary shadow-lg outline-none transition-[background-color,scale] [animation-delay:240ms] hover:bg-accent focus-visible:ring-3 focus-visible:ring-white/70 motion-safe:active:scale-[0.97]`}>
        {pin ? 'Scroll ke bawah' : 'Coba simulasinya'}
        <ChevronDown aria-hidden="true" className="size-5 motion-safe:animate-bounce" />
      </a>
      <Lintasan />
    </div>
  )

  return (
    <div className="-mt-6 lg:-mt-8">
      {pin ? (
        <div ref={track} className="relative" style={{ height: `calc(${stage} * ${2 + SCRUB + DWELL})` }}>
          {hero}
          {/* target anchor; +16px = selisih scroll-padding-top dan tinggi header */}
          <span id="coba" className="absolute" style={{ top: `calc(${stage} + 16px)` }} />
          <span id="coba-bebas" className="absolute" style={{ top: `calc(${stage} * ${1 + SCRUB} + 24px)` }} />
          <div inert={covered} className="sticky flex items-center py-2 lg:py-6" style={{ top: HEADER, height: `calc(${stage})` }}>
            <HeroSim
              fill
              scrollT={t}
              hint={
                <>
                  <p className="text-muted-foreground">Scroll terus. Nanti giliran kamu yang geser.</p>
                  <a href="#coba-bebas" className={`inline-flex min-h-11 items-center px-3 font-semibold text-primary underline underline-offset-4 focus-visible:ring-ring/80 ${ring}`}>
                    Langsung ke slider
                  </a>
                </>
              }
            />
          </div>
        </div>
      ) : (
        <>
          {hero}
          <div id="coba" className="py-10"><HeroSim /></div>
        </>
      )}

      <section aria-labelledby="cara" className="py-16 md:py-24">
        <Reveal as="div" instant={reduced}>
          <div {...rise(0)}>
            <h2 id="cara" className="text-center text-4xl! text-primary md:text-6xl!">Cara belajarnya</h2>
          </div>
        </Reveal>
        <ol className="mt-10 grid gap-5 md:mt-14 md:grid-cols-3">
          {steps(user).map(([Icon, title, text, to, label], i) => (
            <Reveal as="li" key={title} instant={reduced}>
              <div className={`h-full ${rise(i + 1).className}`} style={rise(i + 1).style}>
              <div className={`flex h-full flex-col items-start rounded-3xl p-7 transition-[scale] duration-200 motion-safe:active:scale-[0.98] lg:p-8 ${['bg-tint-blue', 'bg-tint-violet', 'bg-tint-amber'][i]}`}>
                <span className="grid size-16 place-items-center rounded-full bg-background text-primary shadow-md shadow-primary/10">
                  <Icon aria-hidden="true" className="size-8" strokeWidth={1.75} />
                </span>
                <h3 className="mt-6 text-2xl! text-primary">{i + 1}. {title}</h3>
                <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">{text}</p>
                <Link to={to} className={`-ml-3 mt-auto inline-flex min-h-11 items-center gap-1.5 px-3 pt-2 font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-ring/80 ${ring}`}>
                  {label} <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal instant={reduced} aria-labelledby="ajakan" className="relative isolate mb-4 overflow-hidden rounded-3xl bg-primary-deep px-6 py-20 text-center text-primary-foreground md:py-28">
        {/* opasitas 25% di atas primary-deep: garis putih foto pun tetap AA untuk teks putih */}
        <img src="/img/landing/lintasan-biru.webp" alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-25" />
        <div {...rise(0)}>
          <h2 id="ajakan" className="mx-auto max-w-3xl text-4xl! md:text-6xl! md:leading-[1.05]!">
            {user ? 'Lanjut lagi dari tempat kamu terakhir belajar.' : 'Bikin akun, biar progres belajarmu kesimpan.'}
          </h2>
        </div>
        <div {...rise(1)}>
          <Button asChild size="lg" className="mt-10 h-12 bg-background px-8 text-primary shadow-lg hover:bg-accent focus-visible:ring-white/70">
            <Link to={ctaTo}>{ctaLabel} <ArrowRight data-icon="inline-end" /></Link>
          </Button>
        </div>
      </Reveal>
    </div>
  )
}
