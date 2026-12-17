import { describe, it, expect } from 'vitest'
import { glb, glbb, glbbSpeedSquared, parabola, validateGLB, validateGLBB, validateParabola } from '../src/index.js'

describe('data uji SRS 6.2', () => {
  it('GLB', () => {
    expect(glb({ x0: 0, v: 0.5, t: 24 }).s).toBeCloseTo(12, 2)
    expect(glb({ x0: 0, v: 25, t: 120 }).s).toBeCloseTo(3000, 2)
  })
  it('GLBB', () => {
    let r = glbb({ x0: 0, v0: 0, a: 2.5, t: 4 }); expect(r.v).toBeCloseTo(10, 2); expect(r.s).toBeCloseTo(20, 2)
    r = glbb({ x0: 0, v0: 0, a: 9.8, t: 1 }); expect(r.v).toBeCloseTo(9.8, 2); expect(r.s).toBeCloseTo(4.9, 2)
    r = glbb({ x0: 0, v0: 20, a: -4, t: 5 }); expect(r.v).toBeCloseTo(0, 2); expect(r.s).toBeCloseTo(50, 2)
    r = glbb({ x0: 0, v0: 20, a: -5, t: 6 }); expect(r.v).toBeCloseTo(-10, 2); expect(r.s).toBeCloseTo(30, 2); expect(r.distance).toBeCloseTo(50, 2)
  })
  it('GLBB: v² = v₀² + 2·a·s cocok dengan v dari tabel acuan', () => {
    for (const [v0, a, t] of [[0, 2.5, 4], [0, 9.8, 1], [20, -4, 5], [20, -5, 6]]) {
      const r = glbb({ x0: 0, v0, a, t })
      expect(glbbSpeedSquared({ v0, a, s: r.s })).toBeCloseTo(r.v * r.v, 6)
    }
    expect(glbbSpeedSquared({ v0: 0, a: 2.5, s: 20 })).toBe(100)
  })
  it('parabola', () => {
    let p = parabola({ v0: 20, thetaDeg: 30, h0: 0 }); expect(p.T).toBeCloseTo(2.04, 2); expect(p.hMax).toBeCloseTo(5.10, 2); expect(p.R).toBeCloseTo(35.35, 2)
    p = parabola({ v0: 1.5, thetaDeg: 0, h0: 0.8 }); expect(p.T).toBeCloseTo(0.40, 2); expect(p.R).toBeCloseTo(0.61, 2)
  })
  it('validasi', () => {
    expect(validateGLB({ x0: 0, v: 5, t: 0 }).errors.t).toBe('Waktu harus lebih dari 0.')
    expect(validateParabola({ v0: 10, thetaDeg: 0, h0: 0, g: 9.8 }).errors.thetaDeg).toMatch(/sudut/i)
  })
})
