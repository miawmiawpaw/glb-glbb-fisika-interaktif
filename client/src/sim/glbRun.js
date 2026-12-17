import { glb, kmhToMs, msToKmh, parseDecimal, solveGLB, validateGLB } from '@glb/physics'
import { fixed, fmt, term } from './format.js'

const NAMES = { s: 'Perpindahan', v: 'Kecepatan', t: 'Waktu' }

/**
 * Teks form -> { run: { x0, v, t, s, x, steps } } atau { errors: {kolom: pesan}, error: pesan umum }.
 * mode: 'posisi' | 'cari' (tepat satu dari s, v, t dikosongkan). unit: 'm/s' | 'km/jam'.
 */
export function computeGlb(text, mode, unit) {
  const num = (k) => (k === 'v' && unit === 'km/jam' ? kmhToMs(parseDecimal(text.v)) : parseDecimal(text[k]))
  let v = num('v'), t = num('t'), s, unknown
  if (mode === 'cari') {
    const q = {}
    const bad = {}
    for (const k of ['s', 'v', 't']) {
      if (!text[k].trim()) { q[k] = null; unknown = k; continue }
      q[k] = num(k)
      if (Number.isNaN(q[k])) bad[k] = `${NAMES[k]} harus berupa angka, mis. 2,5.`
    }
    if (Object.keys(bad).length) return { errors: bad }
    try {
      ;({ s, v, t } = solveGLB(q))
    } catch (e) {
      // Pembagian nol ditempel ke kolom pembaginya.
      if (unknown === 'v' && q.t === 0) return { errors: { t: e.message } }
      if (unknown === 't' && q.v === 0) return { errors: { v: e.message } }
      return { error: e.message }
    }
  }
  const x0 = parseDecimal(text.x0)
  const check = validateGLB({ x0, v, t })
  if (!check.ok) {
    // Galat pada besaran hasil hitung tidak punya kolom isian untuk ditempeli.
    const { [unknown]: computed, ...errors } = check.errors
    return { errors, error: computed && `${computed} (hasil hitung ${NAMES[unknown].toLowerCase()} di luar batas; periksa nilai yang diisi.)` }
  }
  const r = glb({ x0, v, t })
  if (mode === 'posisi') s = r.s

  const vKnown = unit === 'km/jam' ? `v = ${fmt(parseDecimal(text.v))} km/jam = ${fmt(v)} m/s` : `v = ${fmt(v)} m/s`
  const known = { s: `s = ${fmt(s)} m`, v: vKnown, t: `t = ${fmt(t)} s` }
  // km/jam: v dikonversi ke m/s, 2 desimal membuat substitusi tidak mengalikan ke hasil yang tampil.
  const vTerm = unit === 'km/jam' ? (v < 0 ? `(${fmt(v, 4)})` : fmt(v, 4)) : term(v)
  const how = {
    posisi: ['s = v · t', `s = ${vTerm} m/s · ${fmt(t)} s`],
    s: ['s = v · t', `s = ${vTerm} m/s · ${fmt(t)} s`],
    v: ['v = s / t', `v = ${term(s)} m / ${fmt(t)} s`],
    t: ['t = s / v', `t = ${term(s)} m / ${term(v)} m/s`],
  }[unknown ?? 'posisi']
  const found = {
    s: [`s = ${fixed(s)} m`],
    v: [`v = ${fixed(v)} m/s = ${fixed(msToKmh(v))} km/jam`],
    t: [`t = ${fixed(t)} s`],
  }[unknown ?? 's']
  return {
    run: {
      x0, v, t, s, x: r.x,
      steps: [
        { title: 'Diketahui', lines: [`x₀ = ${fmt(x0)} m`, ...['s', 'v', 't'].filter((k) => (unknown ? k !== unknown : k !== 's')).map((k) => known[k])] },
        { title: 'Rumus', lines: [how[0], 'x = x₀ + s'] },
        { title: 'Substitusi', lines: [how[1], `x = ${term(x0)} m + ${term(s)} m`] },
        { title: 'Hasil', lines: [...found, `x = ${fixed(r.x)} m`] },
      ],
    },
  }
}
