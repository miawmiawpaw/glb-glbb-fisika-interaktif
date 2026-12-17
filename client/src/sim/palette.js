// Warna simulasi (p5 & SVG). Warna bukan satu-satunya pembeda: GLB putus-putus, GLBB penuh, titik henti berlabel.
export const palette = {
  object: '#EA580C', // benda bergerak (oranye)
  glb: { color: '#1D4ED8', dash: [8, 6] }, // biru, garis putus-putus
  glbb: { color: '#1D4ED8', dash: [] }, // biru, garis penuh
  stop: { color: '#DC2626', label: 'v = 0' }, // merah + label
  grid: '#3B82F614', // biru 8% (#RRGGBBAA, diterima p5 color())
  text: '#333333',
  axis: '#5B6270',
}

export default palette
