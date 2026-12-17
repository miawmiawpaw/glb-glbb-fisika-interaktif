import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { glbbStateAt } from '@glb/physics'
import { Button } from '@/components/ui/button'
import { fixed, fmt } from '@/sim/format.js'
import { palette } from '@/sim/palette'

// Sumbu tetap (6 s, 100 m): rentang slider dipilih agar 0 <= x <= 100, jadi efek v dan a terlihat langsung.
const T = 6
const X_MAX = 100
const HOLD = 1
const L = 42
const R = 326
const TOP = 96
const BOT = 236
const trackX = (x) => L + (x / X_MAX) * (R - L)
const px = (t) => L + (t / T) * (R - L)
const py = (x) => BOT - (x / X_MAX) * (BOT - TOP)
const curve = (at, end) =>
  Array.from({ length: 49 }, (_, i) => {
    const t = (end * i) / 48
    return `${px(t).toFixed(1)},${py(at(t).x).toFixed(1)}`
  }).join(' ')

function Slider({ label, unit, value, onChange, ...range }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-primary">{label}</span>
        <span className="font-mono text-primary tabular-nums">{fmt(value)} {unit}</span>
      </span>
      <input
        type="range"
        className="h-11 w-full touch-pan-y cursor-pointer rounded-lg accent-primary"
        aria-label={label}
        aria-valuetext={`${fmt(value)} ${unit}`}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        {...range}
      />
    </label>
  )
}

// scrollT: angka = t dikendalikan scroll (kontrol disembunyikan), null = bebas dimainkan.
export default function HeroSim({ scrollT = null, fill = false, hint }) {
  const scrolled = scrollT !== null
  const [reduced] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [v0, setV0] = useState(4)
  const [a, setA] = useState(1.5)
  const [playing, setPlaying] = useState(!reduced && !scrolled)
  const [clock, setClock] = useState(reduced ? 3 : 0)

  // Lepas dari scroll: mulai dari akhir, terjeda, biar user yang menekan Jalankan.
  useEffect(() => {
    if (!scrolled) return
    setPlaying(false)
    setClock(T)
  }, [scrolled])

  useEffect(() => {
    if (!playing) return
    let id
    let prev
    const frame = (now) => {
      const dt = prev === undefined ? 0 : Math.min(now - prev, 100) / 1000
      prev = now
      setClock((c) => (reduced ? Math.min(c + dt, T) : (c + dt) % (T + HOLD)))
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [playing, reduced])

  // Dengan reduced motion putaran tidak berulang: berhenti di akhir.
  useEffect(() => {
    if (reduced && clock >= T) setPlaying(false)
  }, [reduced, clock])

  const t = scrolled ? scrollT : Math.min(clock, T)
  const at = (q) => glbbStateAt({ x0: 0, v0, a, brake: true }, q)
  const now = at(t)
  const glb = a === 0
  const toggle = () => {
    if (!playing && clock >= T) setClock(0)
    setPlaying(!playing)
  }

  return (
    <section aria-label="Coba simulasi gerak lurus" className={`bg-grid-mm flex min-w-0 flex-col gap-2 rounded-3xl border border-brand/25 p-4 shadow-2xl shadow-primary/15 sm:p-5 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-6 lg:gap-y-4 ${fill ? 'h-full max-h-[36rem] min-h-0 w-full lg:max-h-[34rem]' : ''}`}>
      <div className="flex items-center justify-between gap-3 lg:col-start-2">
        <p aria-live="polite" className="text-primary">
          <strong className="font-heading text-xl font-bold">{glb ? 'GLB' : 'GLBB'}</strong>{' '}
          <span className="text-muted-foreground">{glb ? 'kecepatan tetap' : a > 0 ? 'makin cepat' : 'makin lambat'}</span>
        </p>
        <Button onClick={toggle} size="icon" inert={scrolled} className={`rounded-full transition-opacity ${scrolled ? 'opacity-0' : ''}`} aria-label={playing ? 'Jeda' : 'Jalankan'}>
          {playing ? <Pause /> : <Play />}
        </Button>
      </div>

      <div className={`flex min-h-0 flex-col rounded-xl border bg-background/95 p-2 lg:col-start-1 lg:row-span-3 lg:row-start-1 ${fill ? 'flex-1 basis-40' : ''}`}>
        <svg viewBox="0 0 340 272" className={`block w-full ${fill ? 'min-h-0 flex-1 basis-0' : ''}`} role="img" aria-label={`Benda pada lintasan dan grafik posisi terhadap waktu. Kecepatan awal ${fmt(v0)} m/s, percepatan ${fmt(a)} m/s².`}>
          <line x1={L - 12} x2={R + 12} y1="50" y2="50" stroke={palette.axis} strokeOpacity=".5" />
          {[0, 25, 50, 75, 100].map((x) => (
            <g key={x}>
              <line x1={trackX(x)} x2={trackX(x)} y1="46" y2="54" stroke={palette.axis} strokeOpacity=".5" />
              <text x={trackX(x)} y="70" fontSize="12" textAnchor="middle" fill={palette.axis}>{x}</text>
            </g>
          ))}
          {/* jejak tiap detik: jaraknya sama di GLB, berubah di GLBB */}
          {Array.from({ length: Math.floor(t) + 1 }, (_, s) => (
            <circle key={s} cx={trackX(at(s).x)} cy="34" r="8" fill="#fff" stroke={palette.glbb.color} strokeOpacity=".45" strokeWidth="1.5" />
          ))}
          <circle cx={trackX(now.x)} cy="34" r="13" fill={palette.object} />

          {[0, 50, 100].map((x) => (
            <g key={x}>
              <line x1={L} x2={R} y1={py(x)} y2={py(x)} stroke={palette.axis} strokeOpacity=".12" />
              <text x={L - 7} y={py(x) + 4} fontSize="12" textAnchor="end" fill={palette.axis}>{x}</text>
            </g>
          ))}
          {[0, 2, 4, 6].map((q) => (
            <g key={q}>
              <line x1={px(q)} x2={px(q)} y1={TOP} y2={BOT} stroke={palette.axis} strokeOpacity=".12" />
              <text x={px(q)} y={BOT + 16} fontSize="12" textAnchor="middle" fill={palette.axis}>{q}</text>
            </g>
          ))}
          <path d={`M${L} ${TOP}V${BOT}H${R}`} fill="none" stroke={palette.axis} strokeOpacity=".6" />
          <text x={L + 7} y={TOP + 6} fontSize="12" fontWeight="600" fill={palette.text}>x (m)</text>
          <text x={R} y={BOT + 32} fontSize="12" fontWeight="600" textAnchor="end" fill={palette.text}>t (s)</text>
          <polyline points={curve(at, T)} fill="none" stroke={palette.glbb.color} strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="4 4" />
          <polyline points={curve(at, t)} fill="none" stroke={palette.glbb.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={px(t)} cy={py(now.x)} r="6" fill={palette.object} stroke="#fff" strokeWidth="1.5" />
        </svg>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center lg:col-start-2">
        {[['t', t, 's'], ['x', now.x, 'm'], ['v', now.v, 'm/s']].map(([k, val, unit]) => (
          <div key={k} className="min-w-0 rounded-2xl bg-primary-deep px-1 py-2 text-primary-foreground">
            <dt className="sr-only">{k}</dt>
            <dd className="font-mono text-sm tabular-nums sm:text-base">
              <span aria-hidden="true">{k} </span>{fixed(val, 1)} {unit}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid lg:col-start-2">
      <div inert={scrolled} className={`col-start-1 row-start-1 grid content-start gap-x-6 gap-y-1 transition-[opacity,translate] duration-300 sm:grid-cols-2 lg:grid-cols-1 lg:gap-y-4 ${scrolled ? 'translate-y-3 opacity-0' : ''}`}>
        <Slider label={glb ? 'Kecepatan v' : 'Kecepatan awal v₀'} unit="m/s" value={v0} onChange={setV0} min={1} max={10} step={0.5} />
        <Slider label="Percepatan a" unit="m/s²" value={a} onChange={setA} min={-2} max={2} step={0.5} />
      </div>
      {scrolled && <div className="col-start-1 row-start-1 flex flex-col items-center justify-center text-center">{hint}</div>}
      </div>
    </section>
  )
}
