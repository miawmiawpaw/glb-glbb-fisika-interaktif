export const topicLabel = { glb: 'GLB', glbb: 'GLBB', parabola: 'Parabola' }
export const num = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 })
export const dateTime = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
export const letter = (k) => String.fromCharCode(65 + k)
