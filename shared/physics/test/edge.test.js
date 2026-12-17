import { describe, it, expect } from 'vitest'
import { glb, glbb, glbbStateAt, parabola, parabolaStateAt, parseDecimal, kmhToMs, msToKmh, solveGLB, validateGLB, validateGLBB, validateParabola } from '../src/index.js'

describe('GLBB tepi', () => {
  it('a=0 sama dengan GLB, tStop null', () => {
    const r = glbb({ x0: 5, v0: 3, a: 0, t: 10 }), g = glb({ x0: 5, v: 3, t: 10 })
    expect(r.x).toBeCloseTo(g.x, 6); expect(r.s).toBeCloseTo(g.s, 6)
    expect(r.distance).toBeCloseTo(g.distance, 6); expect(r.v).toBe(3)
    expect(r.tStop).toBeNull(); expect(r.xStop).toBeNull()
    expect(Number.isFinite(r.vAvg)).toBe(true)
  })
  it('berbalik: tStop=4, xStop=40', () => {
    const r = glbb({ x0: 0, v0: 20, a: -5, t: 6 })
    expect(r.tStop).toBeCloseTo(4, 6); expect(r.xStop).toBeCloseTo(40, 6)
  })
  it('tStop null bila di luar (0,t)', () => {
    expect(glbb({ x0: 0, v0: 20, a: -5, t: 4 }).tStop).toBeNull()
    expect(glbb({ x0: 0, v0: 20, a: 5, t: 4 }).tStop).toBeNull()
  })
  it('berhenti tepat di t akhir tidak dihitung berbalik walau ada galat float', () => {
    expect(glbb({ x0: 0, v0: 0.3, a: -0.1, t: 3 }).tStop).toBeNull()
  })
  it('brake menahan di titik berhenti', () => {
    const r = glbb({ x0: 0, v0: 20, a: -5, t: 6, brake: true })
    expect(r.v).toBe(0); expect(r.x).toBeCloseTo(40, 6); expect(r.distance).toBeCloseTo(40, 6)
    const s = glbbStateAt({ x0: 0, v0: 20, a: -5, brake: true }, 5)
    expect(s.v).toBe(0); expect(s.x).toBeCloseTo(40, 6)
    expect(glbbStateAt({ x0: 0, v0: 20, a: -5, brake: false }, 6).v).toBeCloseTo(-10, 6)
  })
})

describe('util', () => {
  it('parseDecimal', () => {
    expect(parseDecimal('2,5')).toBe(2.5); expect(parseDecimal('2.5')).toBe(2.5)
    expect(parseDecimal(' 2,5 ')).toBe(2.5); expect(parseDecimal(3)).toBe(3)
    for (const bad of ['', '  ', 'abc', '1,2,3']) expect(parseDecimal(bad)).toBeNaN()
  })
  it('konversi', () => {
    expect(kmhToMs(36)).toBe(10); expect(msToKmh(10)).toBe(36)
  })
  it('solveGLB', () => {
    expect(solveGLB({ s: 100, v: 10 })).toEqual({ s: 100, v: 10, t: 10 })
    expect(solveGLB({ v: 10, t: 5 }).s).toBe(50)
    expect(solveGLB({ s: 100, t: 4 }).v).toBe(25)
    expect(() => solveGLB({ s: 100, v: 0 })).toThrow('Kecepatan tidak boleh 0 saat menghitung waktu.')
    expect(() => solveGLB({ s: 100, t: 0 })).toThrow('Waktu tidak boleh 0 saat menghitung kecepatan.')
    expect(() => solveGLB({ s: 1, v: 1, t: 1 })).toThrow()
    expect(() => solveGLB({ s: 1 })).toThrow()
  })
})

describe('validasi', () => {
  it('GLBB menolak a=51', () => {
    const r = validateGLBB({ x0: 0, v0: 0, a: 51, t: 1 })
    expect(r.ok).toBe(false); expect(r.errors.a).toBeTruthy()
  })
  it('valid', () => {
    expect(validateGLB({ x0: 0, v: 5, t: 3600 })).toEqual({ ok: true, errors: {} })
    expect(validateGLBB({ x0: -1000, v0: 100, a: -50, t: 1 }).ok).toBe(true)
  })
  it('NaN wajib diisi, batas', () => {
    expect(validateGLB({ x0: NaN, v: 1, t: 1 }).errors.x0).toBe('Posisi awal wajib diisi angka.')
    expect(validateGLB({ x0: 0, v: 1, t: 3601 }).errors.t).toBe('Waktu paling besar 3600 s.')
    expect(validateGLBB({ x0: 1001, v0: 0, a: 0, t: 1 }).errors.x0).toBe('Posisi awal harus antara -1000 dan 1000 m.')
    expect(validateGLB({ x0: 0, v: 101, t: 1 }).errors.v).toBe('Kecepatan harus antara -100 dan 100 m/s.')
  })
  it('parabola', () => {
    expect(validateParabola({ v0: 10, thetaDeg: 0, h0: 1, g: 9.8 }).ok).toBe(true)
    expect(validateParabola({ v0: 0, thetaDeg: 45, h0: 0, g: 9.8 }).errors.v0).toBeTruthy()
    expect(validateParabola({ v0: 10, thetaDeg: 91, h0: 0, g: 9.8 }).errors.thetaDeg).toBeTruthy()
    expect(validateParabola({ v0: 10, thetaDeg: 45, h0: 0, g: 31 }).errors.g).toBeTruthy()
    expect(validateParabola({ v0: 10, thetaDeg: 0, h0: 0, g: 9.8 }).errors.thetaDeg).toContain('sudut'.replace('s', 'S'))
  })
})

describe('parabola state', () => {
  it('posisi akhir = R, y=0', () => {
    const params = { v0: 20, thetaDeg: 30, h0: 0, g: 9.8 }
    const p = parabola(params), s = parabolaStateAt(params, p.T)
    expect(s.x).toBeCloseTo(p.R, 6); expect(s.y).toBeCloseTo(0, 6)
    expect(Math.hypot(s.vx, s.vy)).toBeCloseTo(p.vImpact, 6)
    expect(parabolaStateAt(params, p.tPeak).vy).toBeCloseTo(0, 6)
  })
})
