import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import HeroSim from '@/landing/HeroSim.jsx'
import { palette } from '@/sim/palette'

const straight = (fn) => [0, 1, 2, 3, 4, 5, 6].map((i) => [14 + fn(i), 28])
const topics = [
  { slug: 'glb', name: 'GLB', full: 'Gerak lurus beraturan', formula: 'x = x₀ + v·t', dots: straight((i) => i * 42) },
  { slug: 'glbb', name: 'GLBB', full: 'Gerak lurus berubah beraturan', formula: 'x = x₀ + v₀t + ½at²', dots: straight((i) => 7 * i * i) },
  {
    slug: 'parabola', name: 'Parabola', full: 'Gerak parabola', formula: 'y = v₀ sinθ·t − ½gt²', arc: true,
    dots: [0, 1, 2, 3, 4, 5, 6].map((i) => [14 + i * 42, 40 - 33 * (1 - (i / 3 - 1) ** 2)]),
  },
]

function Door({ slug, name, full, formula, dots, arc }) {
  return (
    <Card className="hover-lift gap-0 py-0">
      <div className="bg-grid-mm border-b px-4 py-5">
        <svg viewBox="0 0 280 48" className="h-12 w-full" aria-hidden="true">
          {arc
            ? <path d="M14 40 Q140 -26 266 40" fill="none" stroke={palette.glbb.color} strokeOpacity=".25" strokeDasharray="3 4" />
            : <line x1="8" x2="272" y1="40" y2="40" stroke={palette.axis} strokeOpacity=".4" />}
          {dots.map(([x, y], i) => {
            const last = i === dots.length - 1
            return <circle key={i} cx={x} cy={y} r={last ? 7 : 5} fill={last ? palette.object : '#fff'} stroke={last ? palette.object : palette.glbb.color} strokeOpacity={last ? 1 : 0.35 + i * 0.08} strokeWidth="1.75" />
          })}
        </svg>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-primary">{name}</h3>
        <p className="mt-1 text-muted-foreground">{full}</p>
        <p className="mt-4 mb-5 font-mono text-sm text-primary tabular-nums">{formula}</p>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <Link to={`/materi/${slug}`} aria-label={`Materi ${name}`}>Materi</Link>
          </Button>
          <Button asChild>
            <Link to={`/simulasi/${slug}`} aria-label={`Simulasi ${name}`}>Simulasi</Link>
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default function Beranda() {
  return (
    <div className="space-y-16 pb-8 md:space-y-24">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="max-w-xl pt-4 lg:pt-0">
          <h1 className="text-[2.5rem]! leading-[1.05]! text-primary sm:text-6xl!">
            Geser angkanya, lihat geraknya.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-pretty text-muted-foreground md:text-xl">
            Belajar GLB, GLBB, dan gerak parabola lewat simulasi.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/materi/glb">Mulai belajar <ArrowRight data-icon="inline-end" /></Link>
          </Button>
        </div>
        <HeroSim />
      </div>

      <section aria-labelledby="topik">
        <h2 id="topik" className="mb-6 text-primary">Pilih topik</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {topics.map((t) => <Door key={t.slug} {...t} />)}
        </div>
      </section>
    </div>
  )
}
