// Menerima "2,5" atau "2.5"; tanpa pemisah ribuan. Kosong/invalid -> NaN.
export function parseDecimal(input) {
  if (typeof input === 'number') return input
  const s = String(input ?? '').trim()
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return NaN
  return Number(s.replace(',', '.'))
}

export const msToKmh = (v) => v * 3.6
export const kmhToMs = (v) => v / 3.6
