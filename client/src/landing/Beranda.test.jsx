import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Beranda from '@/pages/Beranda.jsx'
import { scrollToSim } from './progress.js'

vi.mock('@/auth/AuthContext.jsx', () => ({ useAuth: () => ({ user: null }) }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('scroll -> t: tirai, scrub bolak-balik, lalu bebas', () => {
  const s = 600
  expect(scrollToSim(-20, s, 6)).toEqual({ t: 0, covered: true })
  expect(scrollToSim(s, s, 6)).toEqual({ t: 0, covered: false })
  expect(scrollToSim(s + 450, s, 6).t).toBeCloseTo(3)
  expect(scrollToSim(s + 225, s, 6).t).toBeCloseTo(1.5)
  expect(scrollToSim(s + 900, s, 6).t).toBeNull()
})

test('reduced motion: tanpa tirai/pin, semua tampil, slider langsung bisa dipakai, tanpa autoplay', () => {
  vi.stubGlobal('matchMedia', (q) => ({ matches: q.includes('reduced-motion') }))
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  const { container } = render(<MemoryRouter><Beranda /></MemoryRouter>)
  expect(container.querySelector('[inert]')).toBeNull()
  expect(container.querySelector('.sticky')).toBeNull()
  expect(container.querySelector('[data-shown="false"]')).toBeNull()
  screen.getByLabelText('Percepatan a')
  screen.getByRole('button', { name: 'Jalankan' })
  screen.getByRole('link', { name: 'Daftar' })
})
