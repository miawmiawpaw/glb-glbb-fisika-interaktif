import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import HeroSim from './HeroSim.jsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('reduced motion: tidak autoplay; a = 0 terbaca GLB, a != 0 GLBB', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  render(<HeroSim />)
  screen.getByRole('button', { name: 'Jalankan' })
  expect(screen.getByText('GLBB')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Percepatan a'), { target: { value: '0' } })
  expect(screen.getByText('GLB')).toBeTruthy()
  // t awal 3 s, v = 4 m/s, a = 0 -> x = 12,0 m
  expect(document.body.textContent).toContain('12,0 m')
})
