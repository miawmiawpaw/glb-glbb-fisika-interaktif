import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthContext.jsx'
import KuisAttempt from '@/pages/KuisAttempt.jsx'

const view = {
  id: 7, quizId: 1, title: 'Kuis GLB', submittedAt: null,
  serverNow: '2026-12-17T12:00:00.000Z', deadlineAt: '2026-12-17T12:10:00.000Z',
  questions: [{ id: 3, type: 'numeric', prompt: 'Berapa jaraknya?', options: [] }],
  answers: {},
}
const res = (status, body) => ({ status, ok: status < 400, json: async () => body })
const serve = (put) => {
  const f = vi.fn(async (url, { method }) => {
    if (method === 'PUT') return put()
    return res(200, url === '/api/quizzes' ? [] : view)
  })
  vi.stubGlobal('fetch', f)
  return f
}
const show = () => {
  localStorage.setItem('token', 't')
  localStorage.setItem('user', JSON.stringify({ role: 'siswa' }))
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/kuis/7']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes><Route path="/kuis/:attemptId" element={<KuisAttempt />} /></Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

describe('pengerjaan kuis', () => {
  it('401 saat autosave: jawaban tetap di localStorage dan pesan login muncul', async () => {
    vi.useFakeTimers()
    serve(() => res(401, { error: 'Silakan login terlebih dahulu.' }))
    show()
    await act(() => vi.advanceTimersByTimeAsync(50))
    fireEvent.change(screen.getByLabelText('Jawaban'), { target: { value: '12,5' } })
    await act(() => vi.advanceTimersByTimeAsync(15100))
    expect(JSON.parse(localStorage.getItem('attempt:7'))).toEqual({ 3: '12,5' })
    expect(screen.getByText(/Sesi berakhir, silakan login ulang/)).toBeTruthy()
    expect(sessionStorage.getItem('resumeAttempt')).toBe('7')
  })

  it('offline: jawaban disimpan lokal, dikirim ulang saat tersambung', async () => {
    vi.useFakeTimers()
    let online = false
    const f = serve(() => {
      if (!online) throw new TypeError('Failed to fetch')
      return res(200, { ok: true })
    })
    show()
    await act(() => vi.advanceTimersByTimeAsync(50))
    fireEvent.change(screen.getByLabelText('Jawaban'), { target: { value: '8' } })
    await act(() => vi.advanceTimersByTimeAsync(15100))
    expect(localStorage.getItem('attempt:7')).toBe('{"3":"8"}')
    online = true
    await act(() => vi.advanceTimersByTimeAsync(15100))
    expect(localStorage.getItem('attempt:7')).toBeNull()
    const puts = f.mock.calls.filter((c) => c[1].method === 'PUT')
    expect(JSON.parse(puts.at(-1)[1].body)).toEqual({ answers: { 3: '8' } })
  })

  it('cadangan lokal dipulihkan saat halaman dibuka lagi', async () => {
    localStorage.setItem('attempt:7', '{"3":"42"}')
    serve(() => res(200, { ok: true }))
    show()
    expect((await screen.findByLabelText('Jawaban')).value).toBe('42')
  })
})
