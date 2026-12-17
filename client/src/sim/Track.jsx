import { useMemo } from 'react'
import { Gauge } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import P5Canvas from './P5Canvas.jsx'
import { fmt, niceTicks, tick } from './format.js'
import { palette } from './palette.js'

const H = 210
const LANE = 46 // ruang tambahan untuk lintasan benda pembanding

function sketch(p, getProps) {
  p.draw = () => {
    const { t, tEnd, x, range, dir, marker, ghost } = getProps()
    const pad = 34
    const dy = ghost ? LANE : 0
    const ends = [...(range ?? [x(0), x(tEnd)]), ...(ghost ? [ghost.x(0), ghost.x(tEnd)] : [])]
    const ticks = niceTicks(Math.min(...ends), Math.max(...ends), p.width < 520 ? 3 : 6)
    const X = (m) => pad + ((m - ticks.lo) / (ticks.hi - ticks.lo)) * (p.width - pad * 2)
    const ctx = p.drawingContext
    p.clear()
    p.push()
    p.translate(0, dy)
    p.noStroke()
    const rail = p.color(palette.axis)
    rail.setAlpha(64)
    p.fill(rail)
    p.rect(pad - 8, 164, p.width - pad * 2 + 16, 6, 3)
    p.textFont('JetBrains Mono')
    p.textSize(12)
    p.textAlign(p.CENTER, p.CENTER)
    for (const m of ticks.list) {
      p.stroke(palette.axis)
      p.strokeWeight(1)
      p.line(X(m), 174, X(m), 181)
      p.noStroke()
      p.fill(palette.axis)
      p.text(tick(m) + (m === ticks.hi ? ' m' : ''), X(m), 193)
    }
    // Jejak: posisi tiap seperenam durasi yang sudah dilewati.
    ctx.setLineDash([3, 2])
    p.noFill()
    for (let i = 0; i < 6 && (i * tEnd) / 6 < t; i++) {
      const c = p.color(palette.object)
      c.setAlpha(64 + i * 25)
      p.stroke(c)
      p.strokeWeight(1.5)
      p.rect(X(x((i * tEnd) / 6)) - 15, 138, 30, 20, 5)
    }
    ctx.setLineDash([])
    if (marker) {
      const mx = X(marker.x)
      p.stroke(palette.stop.color)
      p.strokeWeight(1.5)
      ctx.setLineDash([4, 3])
      p.line(mx, 126, mx, 174)
      ctx.setLineDash([])
      p.noStroke()
      p.fill(palette.stop.color)
      p.text(palette.stop.label, mx, 116)
    }
    const cx = X(x(t))
    p.noStroke()
    p.fill(palette.object)
    p.rect(cx - 17, 136, 34, 22, 6)
    p.fill(255, 255, 255, 217)
    p.rect(dir > 0 ? cx + 3 : cx - 12, 141, 9, 7, 1.5)
    p.fill(palette.text)
    p.circle(cx - 9, 160, 8)
    p.circle(cx + 9, 160, 8)
    p.pop()
    if (ghost) {
      const gx = X(ghost.x(t))
      p.noStroke()
      p.fill(rail)
      p.rect(pad - 8, 130, p.width - pad * 2 + 16, 6, 3)
      p.fill('#fff')
      p.stroke(palette.glb.color)
      p.strokeWeight(1.75)
      ctx.setLineDash([5, 3])
      p.rect(gx - 19, 102, 38, 22, 6)
      ctx.setLineDash([])
      p.noStroke()
      p.fill(palette.glb.color)
      p.textFont('JetBrains Mono') // pop() mengembalikan font dan perataan bawaan
      p.textSize(12)
      p.textAlign(p.CENTER, p.CENTER)
      p.text('GLB', gx, 113)
    }
  }
}

/**
 * Lintasan animasi. x(t): posisi (m), v(t): kecepatan (m/s), t: waktu nyata sekarang, tEnd: durasi.
 * Opsional: range [min, max] bila gerak berbalik arah, marker {x} titik v = 0, ghost {x(t)} benda GLB pembanding.
 */
export default function Track({ t, tEnd, x, v, speedup, range, marker, ghost }) {
  const dir = Math.sign(v(t)) || Math.sign(x(tEnd) - x(0)) || 1
  const props = useMemo(() => ({ t, tEnd, x, range, dir, marker, ghost }), [t, tEnd, x, range, dir, marker, ghost])
  return (
    <section aria-label="Animasi" className="bg-grid-mm relative overflow-hidden rounded-xl border">
      <div className="absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
        <dl className="grid grid-cols-[auto_auto] gap-x-1.5 rounded-lg border bg-background/95 px-3 py-2 font-mono text-xs leading-5 tabular-nums">
          <dt>t =</dt><dd className="font-bold text-primary">{fmt(t, 1)} s</dd>
          <dt>x =</dt><dd className="font-bold text-primary">{fmt(x(t), 1)} m</dd>
          <dt>v =</dt><dd className="font-bold text-primary">{fmt(v(t), 1)} m/s</dd>
        </dl>
        {speedup > 1 && (
          <Badge variant="outline" className="h-7 gap-1.5 bg-background px-2.5 text-xs">
            <Gauge aria-hidden="true" /> Animasi dipercepat ×{fmt(speedup, 1)}
          </Badge>
        )}
      </div>
      <P5Canvas sketch={sketch} props={props} height={ghost ? H + LANE : H} />
      <p className="px-3 pb-2 text-xs text-muted-foreground">Kotak oranye = {ghost ? 'benda GLBB, kotak biru berlabel = benda GLB' : 'benda'}, kotak putus-putus = posisi sebelumnya</p>
    </section>
  )
}
