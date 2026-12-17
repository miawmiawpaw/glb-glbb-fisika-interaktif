import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { computeParabola } from './parabolaRun.js'
import SimParabola from '../pages/SimParabola.jsx'

vi.mock('./P5Canvas.jsx', () => ({ default: () => null }))
afterEach(cleanup)

const f = (o) => ({ v0: '20', thetaDeg: '30', h0: '0', g: '9,8', ...o })

describe('computeParabola', () => {
  it('kasus 7 SRS', () => {
    const { run } = computeParabola(f())
    expect(run.T).toBeCloseTo(2.04, 2)
    expect(run.hMax).toBeCloseTo(5.1, 2)
    expect(run.R).toBeCloseTo(35.35, 2)
  })
  it('kasus 8 SRS, input koma', () => {
    const { run } = computeParabola(f({ v0: '1,5', thetaDeg: '0', h0: '0,8' }))
    expect(run.T).toBeCloseTo(0.4, 2)
    expect(run.R).toBeCloseTo(0.61, 2)
  })
  it('keadaan di-clamp ke [0, T] dan y tidak negatif', () => {
    const { run } = computeParabola(f())
    const end = run.stateAt(999)
    expect(end.x).toBeCloseTo(run.R, 9)
    expect(end.y).toBeGreaterThanOrEqual(0)
    expect(end.y).toBeCloseTo(0, 9)
    expect(run.stateAt(-1).x).toBe(0)
  })
  it('vx tetap, vy berubah', () => {
    const { run } = computeParabola(f())
    expect(run.stateAt(0).vy).toBeCloseTo(10, 6)
    expect(run.stateAt(run.tPeak).vy).toBeCloseTo(0, 6)
    expect(run.stateAt(run.T).vy).toBeCloseTo(-10, 6)
    expect(run.stateAt(run.T).vx).toBe(run.stateAt(0).vx)
  })
  it('error validasi', () => {
    expect(computeParabola(f({ thetaDeg: '0' })).errors.thetaDeg).toMatch(/Sudut 0° hanya boleh/)
    expect(computeParabola(f({ g: '' })).errors.g).toBe('Percepatan gravitasi wajib diisi angka.')
  })
})

describe('SimParabola', () => {
  const show = (url) => render(<MemoryRouter initialEntries={[url]}><SimParabola /></MemoryRouter>)
  it('nilai awal dari query (tautan Contoh) dan tabel hasil', () => {
    show('/simulasi/parabola?v0=1.5&thetaDeg=0&h0=0.8&g=9.8')
    expect(screen.getByLabelText(/Kecepatan awal/).value).toBe('1,5')
    expect(screen.getByLabelText(/Ketinggian awal/).value).toBe('0,8')
    for (const k of ['Waktu ke puncak', 'Tinggi maksimum', 'Waktu terbang', 'Jangkauan', 'Kecepatan saat mendarat']) {
      expect(screen.getByRole('rowheader', { name: new RegExp(k) })).toBeTruthy()
    }
    expect(screen.getByRole('row', { name: /Jangkauan/ }).textContent).toContain('0,61 m')
  })
  it('sudut 0 dengan h0 0: error, fokus, tanpa hasil', async () => {
    show('/simulasi/parabola?thetaDeg=0')
    await userEvent.click(screen.getByRole('button', { name: 'Jalankan' }))
    expect(screen.getByText(/Sudut 0° hanya boleh/)).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText(/Sudut/))
    expect(screen.queryByText('Tabel hasil')).toBeNull()
  })
})
