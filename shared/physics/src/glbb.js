// tStop hanya bermakna bila a != 0 dan benda berhenti di dalam (0, t).
function stopTime({ v0, a }, t) {
  if (a === 0) return null
  const ts = -v0 / a
  return ts > 0 && ts < t - 1e-9 ? ts : null // toleransi: -0,3 / -0,1 = 2,9999999999999996
}

export function glbbStateAt({ x0, v0, a, brake = false }, t) {
  const ts = brake && a !== 0 ? -v0 / a : null
  const te = ts !== null && ts > 0 && t > ts ? ts : t
  const x = x0 + v0 * te + 0.5 * a * te * te
  return { x, v: te === t ? v0 + a * t : 0 }
}

export function glbb({ x0, v0, a, t, brake = false }) {
  const tStop = stopTime({ v0, a }, t)
  const xAt = (q) => x0 + v0 * q + 0.5 * a * q * q
  const xStop = tStop === null ? null : xAt(tStop)
  const { x, v } = glbbStateAt({ x0, v0, a, brake }, t)
  const s = x - x0
  const distance = tStop !== null && !brake ? Math.abs(xStop - x0) + Math.abs(x - xStop) : Math.abs(s)
  return { v, x, s, distance, vAvg: t > 0 ? s / t : 0, tStop, xStop }
}

/** Kecepatan kuadrat tanpa waktu: v² = v₀² + 2·a·s (s = perpindahan). */
export const glbbSpeedSquared = ({ v0, a, s }) => v0 * v0 + 2 * a * s
