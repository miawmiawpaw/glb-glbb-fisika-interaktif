import { useMemo } from 'react'
import { Gauge } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import P5Canvas from './P5Canvas.jsx'
import { fixed, fmt, niceTicks, tick } from './format.js'
import { palette } from './palette.js'

function sketch(p, getProps) {
  p.draw = () => {
    const { run, t } = getProps()
    // Margin memuat panah 48 px + labelnya di tiap ujung lintasan.
    const m = { l: 52, r: 78, t: 72, b: 72 }
    const w = p.width - m.l - m.r
    const h = p.height - m.t - m.b
    // Satu faktor untuk x dan y, agar sudut dan bentuk lintasan tidak terdistorsi.
    const scale = Math.min(w / run.R, h / run.hMax)
    const X = (x) => m.l + x * scale
    const Y = (y) => m.t + h - y * scale
    const ctx = p.drawingContext
    const label = (txt, x, y, color, ha = p.CENTER) => {
      p.stroke(255)
      p.strokeWeight(3)
      p.fill(color)
      p.textAlign(ha, p.CENTER)
      p.text(txt, x, y)
    }
    p.clear()
    p.textFont('JetBrains Mono')
    p.textSize(12)

    p.stroke(palette.axis)
    p.strokeWeight(1)
    p.line(m.l, Y(0), m.l + w, Y(0))
    p.line(m.l, m.t, m.l, Y(0))
    const ticks = (max, px) => niceTicks(0, max, Math.max(1, Math.floor(px / 90))).list
    const xs = ticks(w / scale, w).filter((v) => v * scale <= w + 1)
    for (const v of xs) {
      p.stroke(palette.axis)
      p.strokeWeight(1)
      p.line(X(v), Y(0), X(v), Y(0) + 6)
      label(tick(v) + (v === xs[xs.length - 1] ? ' m' : ''), X(v), Y(0) + 19, palette.axis)
    }
    for (const v of ticks(h / scale, h * 1.6).filter((v) => v > 0 && v * scale <= h + 1)) {
      p.stroke(palette.axis)
      p.strokeWeight(1)
      p.line(m.l - 6, Y(v), m.l, Y(v))
      label(tick(v), m.l - 9, Y(v), palette.axis, p.RIGHT)
    }

    const path = (until) => {
      p.noFill()
      p.beginShape()
      for (let i = 0; i <= 120; i++) {
        const s = run.stateAt((until * i) / 120)
        p.vertex(X(s.x), Y(s.y))
      }
      p.endShape()
    }
    p.stroke(palette.axis)
    p.strokeWeight(1.25)
    ctx.setLineDash([4, 4])
    path(run.T)
    ctx.setLineDash([])
    p.stroke(palette.glbb.color)
    p.strokeWeight(2.5)
    if (t > 0) path(t)

    const s = run.stateAt(t)
    const x = X(s.x)
    const y = Y(s.y)
    // Panjang panah sebanding dengan besar komponen; yang terbesar 48 px.
    const k = 48 / Math.max(run.vx, run.v0y, run.vImpact)
    const arrow = (dx, dy, dash) => {
      if (Math.hypot(dx, dy) < 4) return
      p.stroke(palette.text)
      p.strokeWeight(1.75)
      ctx.setLineDash(dash)
      p.line(x, y, x + dx, y + dy)
      ctx.setLineDash([])
      p.push()
      p.translate(x + dx, y + dy)
      p.rotate(Math.atan2(dy, dx))
      p.noStroke()
      p.fill(palette.text)
      p.triangle(3, 0, -6, 4.5, -6, -4.5)
      p.pop()
    }
    arrow(run.vx * k, 0, [])
    arrow(0, -s.vy * k, [4, 2])
    p.noStroke()
    p.fill(palette.object)
    p.circle(x, y, 16)
    const up = s.vy >= 0
    label('vx', x + run.vx * k + 9, y, palette.text, p.LEFT)
    if (Math.abs(s.vy * k) >= 4) label('vy', x, y - s.vy * k + (up ? -13 : 13), palette.text)
  }
}

/** Animasi lintasan parabola. run: hasil computeParabola, t: waktu nyata sekarang (s). */
export default function Trajectory({ run, t, speedup }) {
  const props = useMemo(() => ({ run, t }), [run, t])
  const s = run.stateAt(t)
  const readout = [['t', t, 's'], ['x', s.x, 'm'], ['y', s.y, 'm'], ['vx', s.vx, 'm/s'], ['vy', s.vy, 'm/s']]
  return (
    <section aria-label="Animasi" className="bg-grid-mm overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-start justify-between gap-2 p-3 pb-0">
        <dl className="grid grid-cols-[auto_auto] gap-x-1.5 rounded-lg border bg-background/95 px-3 py-2 font-mono text-xs leading-5 tabular-nums">
          {readout.map(([k, v, unit]) => (
            <div key={k} className="contents">
              <dt>{k} =</dt><dd className="text-right font-bold text-primary">{`${fixed(v)} ${unit}`}</dd>
            </div>
          ))}
        </dl>
        {speedup > 1 && (
          <Badge variant="outline" className="h-7 gap-1.5 bg-background px-2.5 text-xs">
            <Gauge aria-hidden="true" /> Animasi dipercepat ×{fmt(speedup, 1)}
          </Badge>
        )}
      </div>
      <P5Canvas sketch={sketch} props={props} height={390} />
      <p className="px-3 pb-2 text-xs text-muted-foreground">
        Bulatan oranye = benda. Panah penuh = vx (tetap), panah putus-putus = vy (berubah; vy negatif = ke bawah). Skala mendatar dan tegak sama.
      </p>
    </section>
  )
}
