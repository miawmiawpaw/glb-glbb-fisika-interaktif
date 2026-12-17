// Tanpa pemisah ribuan: parseDecimal membaca titik sebagai koma desimal.
const fmt = (n) => n.toLocaleString('id-ID', { useGrouping: false })

// spec: [kunci, nama, min, max, satuan, minEksklusif]
function check(values, spec) {
  const errors = {}
  for (const [key, name, min, max, unit, exclMin] of spec) {
    const v = values[key]
    const u = unit ? ` ${unit}` : ''
    if (typeof v !== 'number' || Number.isNaN(v)) errors[key] = `${name} wajib diisi angka.`
    else if (exclMin && v <= min) errors[key] = `${name} harus lebih dari ${fmt(min)}.`
    else if (exclMin && v > max) errors[key] = `${name} paling besar ${fmt(max)}${u}.`
    else if (!exclMin && (v < min || v > max)) errors[key] = `${name} harus antara ${fmt(min)} dan ${fmt(max)}${u}.`
  }
  return { ok: Object.keys(errors).length === 0, errors }
}

const GLB = [
  ['x0', 'Posisi awal', -1000, 1000, 'm'],
  ['v', 'Kecepatan', -100, 100, 'm/s'],
  ['t', 'Waktu', 0, 3600, 's', true],
]

export const validateGLB = (p) => check(p, GLB)

export const validateGLBB = (p) =>
  check(p, [
    ['x0', 'Posisi awal', -1000, 1000, 'm'],
    ['v0', 'Kecepatan awal', -100, 100, 'm/s'],
    ['a', 'Percepatan', -50, 50, 'm/s²'],
    ['t', 'Waktu', 0, 3600, 's', true],
  ])

export function validateParabola(p) {
  const r = check(p, [
    ['v0', 'Kecepatan awal', 0, 100, 'm/s', true],
    ['thetaDeg', 'Sudut', 0, 90, '°'],
    ['h0', 'Ketinggian awal', 0, 1000, 'm'],
    ['g', 'Percepatan gravitasi', 1, 30, 'm/s²'],
  ])
  if (!r.errors.thetaDeg && !r.errors.h0 && p.thetaDeg === 0 && p.h0 === 0) {
    r.errors.thetaDeg = 'Sudut 0° hanya boleh jika ketinggian awal lebih dari 0, karena benda tidak melayang.'
    r.ok = false
  }
  return r
}
