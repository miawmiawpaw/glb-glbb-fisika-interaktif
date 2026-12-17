// Warna simulasi (p5 & SVG). Warna bukan satu-satunya pembeda: GLB putus-putus, GLBB penuh, titik henti berlabel.
export const palette = {
  object: '#F97316', // benda bergerak (oranye)
  glb: { color: '#1E3A5F', dash: [8, 6] }, // biru tua, garis putus-putus
  glbb: { color: '#1E3A5F', dash: [] }, // biru tua, garis penuh
  stop: { color: '#DC2626', label: 'v = 0' }, // merah + label
  grid: '#64748B14', // slate 8% (#RRGGBBAA, diterima p5 color())
  text: '#0F172A',
  axis: '#475569',
}

export default palette
