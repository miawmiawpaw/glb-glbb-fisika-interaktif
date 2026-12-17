import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Panduan from '@/pages/Panduan.jsx'

afterEach(cleanup)

it('panduan: tiga bagian per peran, masing-masing bisa dituju dari daftar isi', () => {
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Panduan /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'Panduan' })).toBeTruthy()
  for (const [id, name] of [['siswa', 'Panduan Siswa'], ['guru', 'Panduan Guru'], ['admin', 'Panduan Admin']]) {
    expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(`#${id}`)
    expect(screen.getByRole('region', { name }).id).toBe(id)
  }
})
