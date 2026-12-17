import { parabola, parabolaStateAt, parseDecimal, validateParabola } from '@glb/physics'
import { fixed, fmt } from './format.js'

/** Teks form -> { run } atau { errors: {kolom: pesan} }. */
export function computeParabola(text) {
  const p = Object.fromEntries(['v0', 'thetaDeg', 'h0', 'g'].map((k) => [k, parseDecimal(text[k])]))
  const { ok, errors } = validateParabola(p)
  if (!ok) return { errors }

  const r = parabola(p)
  const { v0, thetaDeg, h0, g } = p
  return {
    run: {
      ...p, ...r,
      // parabolaStateAt terus jatuh setelah T: tahan di tanah.
      stateAt: (q) => {
        const s = parabolaStateAt(p, Math.min(r.T, Math.max(0, q)))
        return { ...s, y: Math.max(0, s.y) }
      },
      steps: [
        { title: 'Diketahui', lines: [`v₀ = ${fmt(v0)} m/s`, `θ = ${fmt(thetaDeg)}°`, `h₀ = ${fmt(h0)} m`, `g = ${fmt(g)} m/s²`] },
        { title: 'Komponen kecepatan awal', lines: [`vx = v₀ · cos θ = ${fmt(v0)} · cos ${fmt(thetaDeg)}° = ${fixed(r.vx)} m/s`, `v₀y = v₀ · sin θ = ${fmt(v0)} · sin ${fmt(thetaDeg)}° = ${fixed(r.v0y)} m/s`] },
        {
          title: 'Titik tertinggi',
          lines: r.v0y > 0
            ? [`t puncak = v₀y / g = ${fixed(r.v0y)} / ${fmt(g)} = ${fixed(r.tPeak)} s`, `h maks = h₀ + v₀y² / (2g) = ${fmt(h0)} + ${fixed(r.v0y)}² / (2 · ${fmt(g)}) = ${fixed(r.hMax)} m`]
            : ['Arah awal mendatar (v₀y = 0), jadi titik tertinggi adalah titik awal.'],
        },
        { title: 'Waktu terbang dan jangkauan', lines: ['Benda mendarat saat y = 0: h₀ + v₀y · t − ½ · g · t² = 0', `T = (v₀y + √(v₀y² + 2 · g · h₀)) / g = ${fixed(r.T)} s`, `R = vx · T = ${fixed(r.vx)} · ${fixed(r.T)} = ${fixed(r.R)} m`] },
        { title: 'Hasil', lines: [`t puncak = ${fixed(r.tPeak)} s`, `h maks = ${fixed(r.hMax)} m`, `T = ${fixed(r.T)} s`, `R = ${fixed(r.R)} m`, `v mendarat = √(vx² + vy²) = ${fixed(r.vImpact)} m/s`] },
      ],
    },
  }
}
