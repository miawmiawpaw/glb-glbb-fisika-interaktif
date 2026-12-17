// Grafik statis untuk mockup (SVG piksel-nyata agar teks tetap 12 px di semua lebar). Bukan implementasi p5.
import { useEffect, useRef, useState } from 'react'
import { palette } from '@/sim/palette'

export const fmt = (n, d = 2) => n.toLocaleString('id-ID', { maximumFractionDigits: d })

export function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

const M = { l: 58, r: 104, t: 14, b: 34 }

/**
 * series: [{ fn, label, dash }]  marker: { t, y, label }  cursor: t (garis waktu sekarang)
 */
export default function Plot({ title, height = 200, xMax, yMin = 0, yMax, xTicks, yTicks, xLabel, series, marker, cursor, compact = false }) {
  const [ref, w] = useWidth()
  const m = compact ? { l: 40, r: 70, t: 10, b: 26 } : w < 480 ? { ...M, l: 48, r: 64 } : M
  const iw = Math.max(0, w - m.l - m.r)
  const ih = height - m.t - m.b
  const X = (t) => m.l + (t / xMax) * iw
  const Y = (v) => m.t + ih - ((v - yMin) / (yMax - yMin)) * ih
  const path = (fn) => {
    const n = 60
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * xMax
      return `${i ? 'L' : 'M'}${X(t).toFixed(1)},${Y(fn(t)).toFixed(1)}`
    }).join('')
  }
  return (
    <div ref={ref} className="w-full">
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={title} className="block overflow-visible font-mono text-xs">
          {/* sumbu */}
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={m.l} x2={m.l + iw} y1={Y(v)} y2={Y(v)} stroke={palette.axis} strokeOpacity={v === 0 ? 0.6 : 0.12} />
              <text x={m.l - 8} y={Y(v)} dy="0.32em" textAnchor="end" fill={palette.axis}>{fmt(v)}</text>
            </g>
          ))}
          {xTicks.map((t) => (
            <g key={t}>
              <line x1={X(t)} x2={X(t)} y1={m.t} y2={m.t + ih} stroke={palette.axis} strokeOpacity={0.12} />
              <text x={X(t)} y={m.t + ih + 16} textAnchor="middle" fill={palette.axis}>{fmt(t)}</text>
            </g>
          ))}
          <line x1={m.l} x2={m.l} y1={m.t} y2={m.t + ih} stroke={palette.axis} strokeOpacity={0.6} />
          <text x={m.l + iw + 22} y={m.t + ih + 16} fill={palette.text} fontWeight="700">{xLabel}</text>

          {cursor != null && (
            <line x1={X(cursor)} x2={X(cursor)} y1={m.t} y2={m.t + ih} stroke={palette.axis} strokeDasharray="2 3" strokeWidth={1.25} />
          )}
          {series.map((s) => {
            const end = s.fn(xMax)
            return (
              <g key={s.label}>
                <path d={path(s.fn)} fill="none" stroke={s.color ?? palette.glbb.color} strokeWidth={2.5} strokeDasharray={s.dash?.join(' ')} strokeLinecap="round" />
                <text x={X(xMax) + 8} y={Y(end) + (s.dy ?? 0)} dy="0.32em" fill={s.color ?? palette.glbb.color} fontWeight="700" stroke="#fff" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" className="font-sans text-xs">
                  {s.label}
                </text>
                {cursor != null && s.current && (
                  <circle cx={X(cursor)} cy={Y(s.fn(cursor))} r={5} fill={palette.object} stroke="#fff" strokeWidth={2} />
                )}
              </g>
            )
          })}
          {marker && (
            <g>
              <circle cx={X(marker.t)} cy={Y(marker.y)} r={5.5} fill="#fff" stroke={palette.stop.color} strokeWidth={2.5} />
              <text x={X(marker.t) + 10} y={Y(marker.y) - 11} dy="0.32em" fill={palette.stop.color} fontWeight="700" stroke="#fff" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" className="text-xs">
                {marker.label}
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  )
}
