export function glb({ x0, v, t }) {
  const s = v * t
  return { x: x0 + s, s, distance: Math.abs(s) }
}

// Tepat satu dari s, v, t kosong (null/undefined) -> dihitung.
export function solveGLB({ s, v, t }) {
  const empty = [s, v, t].filter((q) => q == null).length
  if (empty !== 1) throw new Error('Isi tepat dua dari tiga besaran: jarak, kecepatan, waktu.')
  if (s == null) return { s: v * t, v, t }
  if (v == null) {
    if (t === 0) throw new Error('Waktu tidak boleh 0 saat menghitung kecepatan.')
    return { s, v: s / t, t }
  }
  if (v === 0) throw new Error('Kecepatan tidak boleh 0 saat menghitung waktu.')
  return { s, v, t: s / v }
}
