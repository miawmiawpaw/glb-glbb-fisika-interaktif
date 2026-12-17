// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import CountUp from './CountUp.jsx'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('langsung nilai akhir bila reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  expect(render(<CountUp value={87.5} />).container.textContent).toBe('87,5')
})

it('animasi: pembaca layar dapat nilai akhir, selesai tepat di nilai terformat', () => {
  let frame
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('requestAnimationFrame', (cb) => { frame = cb; return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const { container } = render(<CountUp value={1234.5} />)
  expect(container.querySelector('.sr-only').textContent).toBe('1.234,5')
  expect(container.querySelector('[aria-hidden]').textContent).toBe('0')
  act(() => frame(0))
  act(() => frame(700))
  expect(container.innerHTML).toBe('1.234,5')
})
