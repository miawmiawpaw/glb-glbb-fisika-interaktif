import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { computeGlbb } from './glbbRun.js'
import SimGlbb from '../pages/SimGlbb.jsx'

vi.mock('./P5Canvas.jsx', () => ({ default: () => null }))
afterEach(cleanup)

const f = (o) => ({ x0: '0', v0: '20', a: '-5', t: '6', ...o })

describe('computeGlbb', () => {
  it('kasus 6 SRS: berbalik arah pada t = 4', () => {
    const { run } = computeGlbb(f(), false)
    expect(run).toMatchObject({ v: -10, s: 30, distance: 50, vAvg: 5, tStop: 4, xStop: 40 })
    expect(run.range).toEqual([0, 40])
  })
  it('rentang mencakup balik arah ke negatif', () => {
    expect(computeGlbb(f({ v0: '-20', a: '5', t: '8' }), false).run.range).toEqual([-40, 0])
  })
  it('pengereman: diam setelah berhenti', () => {
    const { run } = computeGlbb(f(), true)
    expect(run).toMatchObject({ v: 0, x: 40, s: 40, distance: 40, tStop: 4 })
    expect(run.stateAt(5)).toEqual({ x: 40, v: 0 })
  })
  it('pengereman butuh a berlawanan arah', () => {
    const msg = 'Mode pengereman butuh percepatan berlawanan arah dengan kecepatan awal.'
    for (const o of [{ a: '5' }, { a: '0' }, { v0: '0' }]) expect(computeGlbb(f(o), true).errors.a).toBe(msg)
  })
  it('a = 0 sama dengan GLB', () => {
    expect(computeGlbb(f({ a: '0' }), false).run).toMatchObject({ v: 20, x: 120, tStop: null, xStop: null })
  })
  it('koma dan validasi', () => {
    expect(computeGlbb(f({ a: '2,5', v0: '0', t: '4' }), false).run.x).toBe(20)
    expect(computeGlbb(f({ t: '0' }), false).errors.t).toBe('Waktu harus lebih dari 0.')
  })
})

describe('SimGlbb', () => {
  const show = (url) => render(<MemoryRouter initialEntries={[url]}><SimGlbb /></MemoryRouter>)
  it('nilai awal dari query dan penanda berhenti', () => {
    show('/simulasi/glbb?x0=0&v0=20&a=-5&t=6')
    expect(screen.getByLabelText(/Percepatan/).value).toBe('-5')
    expect(screen.getAllByText(/50,00 m/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Berhenti sesaat t = 4,00 s, x = 40,00 m/).length).toBeGreaterThan(0)
  })
  it('pengereman dengan a searah ditolak di UI', async () => {
    show('/simulasi/glbb?v0=10&a=2&t=5')
    await userEvent.click(screen.getByRole('button', { name: /Mode pengereman/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Jalankan' }))
    expect(screen.getByText('Mode pengereman butuh percepatan berlawanan arah dengan kecepatan awal.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText(/Percepatan/))
  })
  it('preset jatuh bebas', async () => {
    show('/simulasi/glbb')
    await userEvent.click(screen.getByRole('button', { name: /Jatuh bebas/ }))
    expect(screen.getByLabelText(/Kecepatan awal/).value).toBe('0')
    expect(screen.getByLabelText(/Percepatan/).value).toBe('9,8')
  })
  it('tab bandingkan menampilkan kolom GLB', async () => {
    show('/simulasi/glbb')
    await userEvent.click(screen.getByRole('button', { name: 'Bandingkan GLB vs GLBB' }))
    expect(screen.getByRole('columnheader', { name: 'GLB' })).toBeTruthy()
    expect(screen.getAllByText('120,00 m').length).toBeGreaterThan(0)
  })
})
