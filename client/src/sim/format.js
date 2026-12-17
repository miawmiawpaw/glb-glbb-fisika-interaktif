// Format angka Indonesia (koma desimal). fmt: maks d desimal; fixed: tepat d desimal ("12,00").
// Nilai yang membulat ke nol ditampilkan tanpa minus ("0,00", bukan "-0,00").
const zero = (n, d) => (Math.abs(n) < 0.5 / 10 ** d ? 0 : n)
export const fmt = (n, d = 2) => zero(n, d).toLocaleString('id-ID', { maximumFractionDigits: d })
export const fixed = (n, d = 2) => zero(n, d).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
// Label tick: nilainya sudah bulat (niceTicks), jadi jangan dipangkas 2 desimal (step < 0,01 jadi label kembar).
export const tick = (n) => fmt(n, 10)
// Bilangan negatif di substitusi diberi kurung: (−2)
export const term = (n) => (n < 0 ? `(${fmt(n)})` : fmt(n))

// Tick "rapi" (1, 2, 2,5, 5 × 10^k) yang mencakup [min, max].
export function niceTicks(min, max, count = 5) {
  if (min === max) { min -= 1; max += 1 }
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw * 0.999)
  const lo = Math.floor(min / step + 1e-9) * step
  const hi = Math.ceil(max / step - 1e-9) * step
  const list = []
  for (let v = lo; v <= hi + step / 2; v += step) list.push(Number(v.toPrecision(12)))
  return { lo, hi, list }
}
