import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Materi from '@/pages/Materi.jsx'
import Contoh from '@/pages/Contoh.jsx'

vi.mock('@/sim/P5Canvas.jsx', () => ({ default: () => null }))

const example = {
  id: 1, topicSlug: 'glb', title: 'Eskalator', story: 'Cerita.', known: { v: '0,5 m/s' }, question: 'Berapa jarak?',
  solution: ['x = 12 m'], simplification: 'Kecepatan dianggap tetap.', simType: 'glb', simParams: { x0: 0, v: 0.5, t: 24 },
}
const routes = {
  '/api/topics/glb': { topic: { title: 'GLB', objectives: 'Memahami GLB.' }, materials: [{ id: 1, title: 'Materi GLB' }] },
  '/api/materials/1': { sections: [
    { heading: 'Konsep', body: 'isi', media: [
      { type: 'image', url: '/a.png', alt: 'gambar lintasan' },
      { type: 'audio', url: '/a.mp3', alt: 'nada' },
      { type: 'video', url: '/a.mp4', alt: 'animasi', captions_url: '/a.vtt' },
    ] },
    { heading: 'Rumus', body: 'x = x0 + v t', media: [] },
  ] },
  '/api/examples?topic=glb': [example],
}
const show = (url) => {
  vi.stubGlobal('fetch', vi.fn(async (path) => ({ ok: path in routes, status: path in routes ? 200 : 404, json: async () => routes[path] ?? { error: 'Topik tidak ditemukan.' } })))
  return render(
    <MemoryRouter initialEntries={[url]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/materi/:slug" element={<Materi />} />
        <Route path="/contoh/:slug" element={<Contoh />} />
      </Routes>
    </MemoryRouter>,
  )
}
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('materi: media tanpa autoplay, captions, navigasi bagian, tautan simulasi', async () => {
  const { container } = show('/materi/glb')
  await screen.findByRole('heading', { name: 'Konsep' })
  expect(screen.getByAltText('gambar lintasan')).toBeTruthy()
  expect(container.querySelector('audio[controls]:not([autoplay])')).toBeTruthy()
  expect(container.querySelector('video[controls]:not([autoplay]) track[kind="captions"]').getAttribute('src')).toBe('/a.vtt')
  expect((await screen.findByRole('link', { name: 'Coba Simulasi' })).getAttribute('href')).toBe('/simulasi/glb?x0=0&v=0.5&t=24')
  expect(screen.getByRole('button', { name: 'Sebelumnya' }).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
  await screen.findByRole('heading', { name: 'Rumus' })
  expect(screen.getByRole('button', { name: 'Berikutnya' }).disabled).toBe(true)
})

it('materi: topik tak dikenal menampilkan pesan server', async () => {
  show('/materi/xyz')
  expect((await screen.findByRole('alert')).textContent).toBe('Topik tidak ditemukan.')
})

it('contoh: penyelesaian tersembunyi sampai diklik; query simulasi terisi', async () => {
  show('/contoh/glb')
  const btn = await screen.findByRole('button', { name: 'Lihat Penyelesaian' })
  expect(screen.queryByText('x = 12 m')).toBeNull()
  fireEvent.click(btn)
  expect(screen.getByText('x = 12 m')).toBeTruthy()
  expect(screen.getByText('Kecepatan dianggap tetap.')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Coba di Simulasi/ }).getAttribute('href')).toBe('/simulasi/glb?x0=0&v=0.5&t=24')
})
