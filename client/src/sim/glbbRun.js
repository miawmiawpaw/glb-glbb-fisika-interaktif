import { glbb, glbbSpeedSquared, glbbStateAt, parseDecimal, validateGLBB } from '@glb/physics'
import { fixed, fmt, term } from './format.js'

const BRAKE_ERROR = 'Mode pengereman butuh percepatan berlawanan arah dengan kecepatan awal.'

/** Teks form -> { run } atau { errors: {kolom: pesan} }. */
export function computeGlbb(text, brake) {
  const p = Object.fromEntries(['x0', 'v0', 'a', 't'].map((k) => [k, parseDecimal(text[k])]))
  const { ok, errors } = validateGLBB(p)
  if (brake && !errors.v0 && !errors.a && p.a * p.v0 >= 0) return { errors: { ...errors, a: BRAKE_ERROR } }
  if (!ok) return { errors }

  const { x0, v0, a, t } = p
  const r = glbb({ ...p, brake })
  // Ekstrem x(t) hanya mungkin di ujung waktu atau di titik v = 0.
  const xs = [x0, r.x, ...(r.tStop === null ? [] : [r.xStop])]
  const stopped = brake && r.tStop !== null
  const te = stopped ? r.tStop : t
  return {
    run: {
      ...p, ...r, brake,
      range: [Math.min(...xs), Math.max(...xs)],
      stateAt: (q) => glbbStateAt({ x0, v0, a, brake }, q),
      steps: [
        { title: 'Diketahui', lines: [`x₀ = ${fmt(x0)} m`, `v₀ = ${fmt(v0)} m/s`, `a = ${fmt(a)} m/s²`, `t = ${fmt(t)} s`] },
        { title: 'Rumus', lines: ['v = v₀ + a · t', 'x = x₀ + v₀ · t + ½ · a · t²', 's = x − x₀', 'v² = v₀² + 2 · a · s'] },
        ...(r.tStop === null ? [] : [{
          title: 'Titik berhenti',
          lines: [
            `v = 0 → t = −v₀ / a = ${fmt(r.tStop)} s`,
            `x = ${fixed(r.xStop)} m`,
            stopped ? 'Mode pengereman: setelah saat ini benda tetap diam.' : 'Setelah saat ini benda berbalik arah.',
          ],
        }]),
        {
          title: 'Substitusi',
          lines: [
            ...(stopped ? [`Gerak hanya berlangsung sampai t = ${fmt(te)} s`] : []),
            `v = ${term(v0)} + ${term(a)} · ${fmt(te)}`,
            `x = ${term(x0)} + ${term(v0)} · ${fmt(te)} + ½ · ${term(a)} · ${fmt(te)}²`,
            `s = ${term(r.x)} − ${term(x0)}`,
          ],
        },
        {
          title: 'Hasil',
          lines: [`v = ${fixed(r.v)} m/s`, `x = ${fixed(r.x)} m`, `s = ${fixed(r.s)} m`, `jarak tempuh = ${fixed(r.distance)} m`, `v rata-rata = s / t = ${fixed(r.vAvg)} m/s`, `v² = v₀² + 2 · a · s = ${fixed(glbbSpeedSquared({ v0, a, s: r.s }))} m²/s²`],
        },
      ],
    },
  }
}

/** Titik grafik x–t dan v–t; saat v = 0 selalu ikut agar puncak dan patahan pengereman tepat. */
export function samples(run) {
  const ts = Array.from({ length: 121 }, (_, i) => (run.t * i) / 120)
  if (run.tStop !== null) ts.push(run.tStop)
  ts.sort((p, q) => p - q)
  const states = ts.map((q) => [q, run.stateAt(q)])
  return { x: states.map(([q, s]) => [q, s.x]), v: states.map(([q, s]) => [q, s.v]) }
}
