import { useMemo } from 'react'
import P5Canvas from './P5Canvas.jsx'
import { fmt, niceTicks, tick } from './format.js'
import { palette } from './palette.js'

const MONO = 'JetBrains Mono'

// Nilai y pada waktu t (interpolasi linear); null bila t di luar garis.
function at(points, t) {
  for (let i = 1; i < points.length; i++) {
    const [t0, y0] = points[i - 1]
    const [t1, y1] = points[i]
    if (t >= t0 && t <= t1) return t1 === t0 ? y1 : y0 + ((t - t0) / (t1 - t0)) * (y1 - y0)
  }
  return null
}

function sketch(p, getProps) {
  p.draw = () => {
    const { series, xLabel, cursorT, markers } = getProps()
    const narrow = p.width < 480
    const m = narrow ? { l: 46, r: 58, t: 14, b: 42 } : { l: 58, r: 104, t: 14, b: 42 }
    const iw = p.width - m.l - m.r
    const ih = p.height - m.t - m.b
    const all = series.flatMap((s) => s.points)
    const xt = niceTicks(0, Math.max(0, ...all.map((q) => q[0])), narrow ? 3 : 5)
    const ys = [...all.map((q) => q[1]), ...markers.map((q) => q.y)]
    const yt = niceTicks(Math.min(0, ...ys), Math.max(0, ...ys), 4)
    const X = (t) => m.l + (t / xt.hi) * iw
    const Y = (v) => m.t + ih - ((v - yt.lo) / (yt.hi - yt.lo)) * ih
    const ctx = p.drawingContext
    const line = (color, weight, dash = []) => {
      p.stroke(color)
      p.strokeWeight(weight)
      ctx.setLineDash(dash)
    }
    const label = (txt, x, y, color, h = p.LEFT, style = p.NORMAL) => {
      // Halo putih agar label terbaca di atas garis.
      p.stroke(255)
      p.strokeWeight(3)
      ctx.setLineDash([])
      p.fill(color)
      p.textAlign(h, p.CENTER)
      p.textStyle(style)
      p.text(txt, x, y)
    }
    const faint = p.color(palette.axis)
    faint.setAlpha(31)
    const strong = p.color(palette.axis)
    strong.setAlpha(153)

    p.clear()
    p.textFont(MONO)
    p.textSize(12)
    for (const v of yt.list) {
      line(v === 0 ? strong : faint, 1)
      p.line(m.l, Y(v), m.l + iw, Y(v))
      label(tick(v), m.l - 6, Y(v), palette.axis, p.RIGHT)
    }
    for (const t of xt.list) {
      line(faint, 1)
      p.line(X(t), m.t, X(t), m.t + ih)
      label(tick(t), X(t), m.t + ih + 13, palette.axis, p.CENTER)
    }
    line(strong, 1)
    p.line(m.l, m.t, m.l, m.t + ih)
    label(xLabel, m.l + iw / 2, m.t + ih + 31, palette.text, p.CENTER, p.BOLD)

    if (cursorT != null) {
      line(palette.axis, 1.25, [2, 3])
      p.line(X(cursorT), m.t, X(cursorT), m.t + ih)
    }
    const placed = []
    for (const s of series) {
      if (!s.points.length) continue
      line(s.color, 2.5, s.dash)
      p.noFill()
      p.beginShape()
      for (const [t, y] of s.points) p.vertex(X(t), Y(y))
      p.endShape()
      const [te, ye] = s.points[s.points.length - 1]
      let ly = Y(ye)
      // Label garis tidak boleh bertumpuk.
      const step = ly > m.t + ih / 2 ? -14 : 14 // arah tetap, agar loop pasti berhenti
      while (placed.some((o) => Math.abs(o - ly) < 14)) ly += step
      placed.push(ly)
      ctx.setLineDash([])
      label(s.label, X(te) + 8, ly, s.color, p.LEFT, p.BOLD)
    }
    ctx.setLineDash([])
    for (const k of markers) {
      p.fill('#fff')
      p.stroke(palette.stop.color)
      p.strokeWeight(2.5)
      p.circle(X(k.t), Y(k.y), 11)
      const right = X(k.t) < m.l + iw * 0.7
      label(k.label, X(k.t) + (right ? 10 : -10), Math.max(m.t + 6, Y(k.y) - 14), palette.stop.color, right ? p.LEFT : p.RIGHT, p.BOLD)
    }
    if (cursorT != null) {
      for (const s of series) {
        const y = at(s.points, cursorT)
        if (y == null) continue
        p.fill(palette.object)
        p.stroke('#fff')
        p.strokeWeight(2)
        p.circle(X(cursorT), Y(y), 11)
      }
    }
  }
}

const none = []

/**
 * series: [{ label, color, dash, points: [[t, y]] }]; yLabel/xLabel dengan satuan, mis. "x (m)";
 * cursorT: waktu sekarang; markers: [{ t, y, label }].
 */
export default function MotionGraph({ series, xLabel, yLabel, cursorT, markers = none, height = 210 }) {
  const props = useMemo(() => ({ series, xLabel, cursorT, markers }), [series, xLabel, cursorT, markers])
  const title = `Grafik ${yLabel} terhadap ${xLabel}`
  const summary = [
    ...series
      .filter((s) => s.points.length)
      .map((s) => {
        const [t0, y0] = s.points[0]
        const [t1, y1] = s.points[s.points.length - 1]
        return `Garis ${s.label}: dari ${fmt(y0)} pada t = ${fmt(t0)} sampai ${fmt(y1)} pada t = ${fmt(t1)}.`
      }),
    ...markers.map((k) => `Penanda ${k.label} pada t = ${fmt(k.t)}.`),
  ].join(' ')
  return (
    <div role="img" aria-label={`${title}. ${summary}`} className="bg-grid-mm min-w-0 rounded-lg border p-2 sm:p-3 sm:pb-0">
      <p className="font-mono text-sm font-bold">{yLabel}</p>
      <P5Canvas sketch={sketch} props={props} height={height} />
      <p className="sr-only">{summary}</p>
    </div>
  )
}
