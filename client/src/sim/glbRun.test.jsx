import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { computeGlb } from './glbRun.js'
import SimGlb from '../pages/SimGlb.jsx'

vi.mock('./P5Canvas.jsx', () => ({ default: () => null }))
afterEach(cleanup)

const f = (o) => ({ x0: '0', s: '', v: '', t: '', ...o })

describe('computeGlb', () => {
  it('posisi: v=0,5 t=24 -> 12 m', () => {
    expect(computeGlb(f({ v: '0,5', t: '24' }), 'posisi', 'm/s').run.x).toBe(12)
  })
  it('km/jam dikonversi', () => {
    expect(computeGlb(f({ v: '36', t: '2' }), 'posisi', 'km/jam').run.v).toBeCloseTo(10)
  })
  it('km/jam: substitusi memakai v 4 desimal', () => {
    expect(computeGlb(f({ v: '10', t: '24' }), 'posisi', 'km/jam').run.steps[2].lines[0]).toBe('s = 2,7778 m/s · 24 s')
  })
  it('t = 0 ditolak', () => {
    expect(computeGlb(f({ v: '1', t: '0' }), 'posisi', 'm/s').errors.t).toBe('Waktu harus lebih dari 0.')
  })
  it('mencari t; bagi nol dan isian kurang memberi pesan', () => {
    expect(computeGlb(f({ s: '12', v: '0,5' }), 'cari', 'm/s').run.t).toBe(24)
    expect(computeGlb(f({ s: '12', v: '0' }), 'cari', 'm/s').errors.v).toMatch(/Kecepatan tidak boleh 0/)
    expect(computeGlb(f({ s: '12', t: '0' }), 'cari', 'm/s').errors.t).toMatch(/Waktu tidak boleh 0/)
    expect(computeGlb(f({ s: '12' }), 'cari', 'm/s').error).toMatch(/tepat dua/)
    expect(computeGlb(f({ s: '-12', v: '2' }), 'cari', 'm/s').error).toMatch(/Waktu harus lebih dari 0/)
  })
})

describe('SimGlb', () => {
  const show = (url) => render(<MemoryRouter initialEntries={[url]}><SimGlb /></MemoryRouter>)
  it('nilai awal dari query (koma) langsung terhitung', () => {
    show('/simulasi/glb?x0=0&v=0,5&t=24')
    expect(screen.getByLabelText(/Kecepatan/).value).toBe('0,5')
    expect(screen.getAllByText(/12,00 m/).length).toBeGreaterThan(0)
  })
  it('mode cari: bagi nol -> error di kolom t + fokus; teks mentah bertahan saat remount', async () => {
    show('/simulasi/glb')
    const cari = () => userEvent.click(screen.getByRole('button', { name: 'Hitung s / v / t' }))
    await cari()
    await userEvent.type(screen.getByLabelText(/Perpindahan/), '12m')
    await userEvent.click(screen.getByRole('button', { name: 'Hitung posisi' }))
    await cari()
    const s = screen.getByLabelText(/Perpindahan/)
    expect(s.value).toBe('12m')
    await userEvent.clear(s)
    await userEvent.type(s, '12')
    await userEvent.clear(screen.getByLabelText(/Kecepatan/))
    const t = screen.getByLabelText(/Waktu/)
    await userEvent.clear(t)
    await userEvent.type(t, '0')
    await userEvent.type(s, '{Enter}')
    expect(screen.getByText(/Waktu tidak boleh 0/)).toBeTruthy()
    expect(t.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(t)
  })
  it('Enter dengan t=0 menampilkan error dan tidak ada animasi', async () => {
    show('/simulasi/glb?v=2.5&t=24')
    const t = screen.getByLabelText(/Waktu/)
    await userEvent.clear(t)
    await userEvent.type(t, '0{Enter}')
    expect(screen.getByText('Waktu harus lebih dari 0.')).toBeTruthy()
    expect(screen.queryByLabelText('Animasi')).toBeNull()
  })
})
