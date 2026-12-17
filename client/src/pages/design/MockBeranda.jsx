// Mockup statis Beranda (data dummy, belum terhubung API).
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, MonitorPlay, Lightbulb, ClipboardCheck } from 'lucide-react'
import Hero from '@/components/Hero'
import TopicCard from '@/components/TopicCard'
import { Button } from '@/components/ui/button'
import { palette } from '@/sim/palette'
import Plot, { useWidth } from './Plot'

const T = [0, 1, 2, 3, 4, 5, 6, 7]
const glb = (t) => 10 * t
const glbb = (t) => 1.25 * t * t

function StrobeRow({ label, hint, fn, xMax = 80 }) {
  const [ref, w] = useWidth()
  const pad = 14
  const X = (x) => pad + (x / xMax) * (w - pad * 2)
  return (
    <div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-bold text-primary">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </p>
      <div ref={ref} className="mt-1.5">
        {w > 0 && (
          <svg width={w} height={34} aria-hidden="true" className="block">
            <line x1={pad} x2={w - pad} y1={27} y2={27} stroke={palette.axis} strokeOpacity=".5" />
            {T.map((t, i) => {
              const last = i === T.length - 1
              return (
                <g key={t}>
                  <line x1={X(fn(t))} x2={X(fn(t))} y1={24} y2={30} stroke={palette.axis} strokeOpacity=".7" />
                  <circle cx={X(fn(t))} cy={13} r={last ? 8 : 6} fill={last ? palette.object : '#fff'} stroke={last ? palette.object : palette.glbb.color} strokeOpacity={last ? 1 : 0.25 + i * 0.08} strokeWidth="1.75" />
                </g>
              )
            })}
          </svg>
        )}
      </div>
    </div>
  )
}

function MotionPreview() {
  return (
    <div className="bg-grid-mm relative mx-auto max-w-[520px] rounded-2xl border p-5 shadow-xl shadow-primary/5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-mono text-xs font-medium text-muted-foreground">jejak benda · tiap 1 s</p>
        <span className="rounded-full border bg-background px-2.5 py-1 font-mono text-xs text-primary tabular-nums">t = 7 s</span>
      </div>
      <div className="space-y-4">
        <StrobeRow label="GLB" hint="jarak tiap detik sama" fn={glb} />
        <StrobeRow label="GLBB" hint="jarak tiap detik bertambah" fn={glbb} />
      </div>
      <div className="mt-5 rounded-xl border bg-background/90 p-3">
        <p className="mb-1 font-mono text-xs font-bold text-foreground">x (m)</p>
        <Plot
          compact
          title="Grafik posisi terhadap waktu untuk GLB dan GLBB"
          height={150}
          xMax={7}
          yMax={80}
          xTicks={[0, 2, 4, 6]}
          yTicks={[0, 40, 80]}
          xLabel="t (s)"
          series={[
            { fn: glb, label: 'GLB', dash: palette.glb.dash, dy: -7 },
            { fn: glbb, label: 'GLBB', dy: 7 },
          ]}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs text-primary">
        <span className="rounded-md border bg-background px-2 py-1">x = x₀ + v·t</span>
        <span className="rounded-md border bg-background px-2 py-1">x = x₀ + v₀t + ½at²</span>
      </div>
    </div>
  )
}

function Mini({ dots, arc }) {
  return (
    <svg viewBox="0 0 280 48" className="h-12 w-full" aria-hidden="true">
      {!arc && <line x1="8" x2="272" y1="40" y2="40" stroke={palette.axis} strokeOpacity=".4" />}
      {arc && <path d="M14 40 Q140 -26 266 40" fill="none" stroke={palette.glbb.color} strokeOpacity=".25" strokeDasharray="3 4" />}
      {dots.map(([x, y], i) => {
        const last = i === dots.length - 1
        return <circle key={i} cx={x} cy={y} r={last ? 7 : 5} fill={last ? palette.object : '#fff'} stroke={last ? palette.object : palette.glbb.color} strokeOpacity={last ? 1 : 0.35 + i * 0.08} strokeWidth="1.75" />
      })}
    </svg>
  )
}

const topics = [
  {
    code: '01 · GLB',
    title: 'Gerak Lurus Beraturan',
    description: 'Kecepatan tetap, jarak yang ditempuh tiap detik selalu sama.',
    formula: 'x = x₀ + v·t',
    visual: <Mini dots={[0, 1, 2, 3, 4, 5, 6].map((i) => [14 + i * 42, 28])} />,
    progress: 100,
    to: '/materi/glb',
  },
  {
    code: '02 · GLBB',
    title: 'Gerak Lurus Berubah Beraturan',
    description: 'Ada percepatan tetap, kecepatan bertambah atau berkurang secara teratur.',
    formula: ['v = v₀ + a·t', 'x = x₀ + v₀t + ½at²'],
    visual: <Mini dots={[0, 1, 2, 3, 4, 5, 6].map((i) => [14 + 7.3 * i * i, 28])} />,
    progress: 40,
    to: '/materi/glbb',
  },
  {
    code: '03 · Parabola',
    title: 'Gerak Parabola',
    description: 'Gabungan GLB mendatar dan GLBB vertikal karena gravitasi.',
    formula: 'y = h₀ + v₀ sinθ·t − ½gt²',
    visual: <Mini arc dots={[0, 1, 2, 3, 4, 5, 6].map((i) => { const x = 14 + i * 42; const u = (x - 140) / 126; return [x, 40 - 33 * (1 - u * u)] })} />,
    progress: 0,
    to: '/materi/parabola',
  },
]

const steps = [
  { icon: BookOpen, title: 'Baca materi', text: 'Konsep dijelaskan per langkah, singkat dan bergambar.' },
  { icon: MonitorPlay, title: 'Coba simulasi', text: 'Ubah v₀, a, atau t lalu amati gerak dan grafiknya.' },
  { icon: Lightbulb, title: 'Lihat contoh', text: 'Soal sehari-hari dibahas dari diketahui sampai hasil.' },
  { icon: ClipboardCheck, title: 'Kerjakan kuis', text: 'Nilai langsung keluar, lengkap dengan pembahasan.' },
]

export default function MockBeranda() {
  return (
    <div className="space-y-16 pb-8 md:space-y-24">
      <Hero
        eyebrow="Fisika kelas X · Kinematika"
        title="Lihat rumus, gerak, dan grafik sekaligus."
        lede="Lab Gerak membantu kamu memahami GLB, GLBB, dan gerak parabola lewat simulasi interaktif. Ubah angkanya, lihat bendanya bergerak, dan grafiknya ikut tergambar."
        primary={{ to: '/simulasi/glb', label: 'Coba simulasi' }}
        secondary={{ to: '/materi/glb', label: 'Mulai dari materi GLB' }}
        note="Gratis untuk siswa dan guru. Bisa dibuka di ponsel."
        media={<MotionPreview />}
      />

      <section aria-labelledby="topik">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Materi</p>
            <h2 id="topik" className="mt-2 text-3xl font-extrabold tracking-tight text-primary">Tiga topik, satu cara belajar</h2>
          </div>
          <p className="max-w-md text-muted-foreground">Mulai dari GLB, lanjut ke GLBB, lalu gabungkan keduanya di gerak parabola.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {topics.map((t) => <TopicCard key={t.code} {...t} />)}
        </div>
      </section>

      <section aria-labelledby="cara" className="rounded-2xl border bg-muted/40 p-6 md:p-10">
        <h2 id="cara" className="text-2xl font-extrabold tracking-tight text-primary">Cara belajar di Lab Gerak</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary font-mono text-sm font-bold text-primary-foreground">{i + 1}</span>
                <s.icon className="size-5 text-primary" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-bold text-foreground">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative overflow-hidden rounded-2xl bg-primary px-6 py-10 text-primary-foreground md:px-12 md:py-14">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:40px_40px]" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Penasaran kapan mobil berhenti saat mengerem?</h2>
            <p className="mt-2 text-primary-foreground/80">Masukkan kecepatan awal dan perlambatannya, lalu lihat titik <span className="font-mono">v = 0</span> di grafik.</p>
          </div>
          <Button asChild size="lg" variant="secondary" className="bg-white text-primary hover:bg-white/90 focus-visible:border-white focus-visible:ring-white/70">
            <Link to="/simulasi/glbb">Buka simulasi GLBB <ArrowRight data-icon="inline-end" /></Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
