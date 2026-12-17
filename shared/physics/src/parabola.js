const rad = (d) => (d * Math.PI) / 180

export function parabola({ v0, thetaDeg, h0, g = 9.8 }) {
  const vx = v0 * Math.cos(rad(thetaDeg))
  const v0y = v0 * Math.sin(rad(thetaDeg))
  const tPeak = v0y > 0 ? v0y / g : 0
  const hMax = h0 + (v0y > 0 ? (v0y * v0y) / (2 * g) : 0)
  const T = (v0y + Math.sqrt(v0y * v0y + 2 * g * h0)) / g
  return { vx, v0y, tPeak, hMax, T, R: vx * T, vImpact: Math.hypot(vx, v0y - g * T) }
}

export function parabolaStateAt({ v0, thetaDeg, h0, g = 9.8 }, t) {
  const vx = v0 * Math.cos(rad(thetaDeg))
  const v0y = v0 * Math.sin(rad(thetaDeg))
  return { x: vx * t, y: h0 + v0y * t - 0.5 * g * t * t, vx, vy: v0y - g * t }
}
