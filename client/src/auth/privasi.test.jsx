import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import Layout from '@/layout/Layout.jsx'
import Login from '@/pages/Login.jsx'
import LupaSandi from '@/pages/LupaSandi.jsx'
import Privasi from '@/pages/Privasi.jsx'
import Syarat from '@/pages/Syarat.jsx'
import Result from '@/quiz/Result.jsx'

const stub = (status, body) => {
  const f = vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => body })
  vi.stubGlobal('fetch', f)
  return f
}
const show = (el) => render(<AuthProvider><MemoryRouter>{el}</MemoryRouter></AuthProvider>)
const signIn = () => {
  localStorage.setItem('token', 't')
  localStorage.setItem('user', JSON.stringify({ role: 'siswa', name: 'Budi' }))
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('privasi & syarat', () => {
  it('privasi merujuk UU 27/2022; hapus akun tidak tampil untuk tamu', () => {
    show(<Privasi />)
    expect(document.body.textContent).toContain('27 Tahun 2022')
    expect(screen.queryByRole('button', { name: /Hapus akun/ })).toBeNull()
  })
  it('syarat bukan placeholder', () => {
    show(<Syarat />)
    expect(document.body.textContent).not.toContain('sedang disiapkan')
  })
  it('hapus akun mengirim sandi lalu mengeluarkan sesi', async () => {
    signIn()
    const f = stub(204, null)
    show(<Privasi />)
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Hapus akun saya' }))
    expect(await screen.findByText(/sudah dihapus/)).toBeTruthy()
    expect(f).toHaveBeenCalledWith('/api/auth/me', expect.objectContaining({ method: 'DELETE', body: '{"password":"Password123"}' }))
    expect(localStorage.getItem('token')).toBeNull()
  })
  it('sandi salah tampil di field, sesi tetap', async () => {
    signIn()
    stub(400, { error: 'Kata sandi salah.', fields: { password: 'Kata sandi salah. Coba lagi.' } })
    show(<Privasi />)
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'salah')
    await userEvent.click(screen.getByRole('button', { name: 'Hapus akun saya' }))
    expect(await screen.findByText('Kata sandi salah. Coba lagi.')).toBeTruthy()
    expect(localStorage.getItem('token')).toBe('t')
  })
})

describe('validasi email kosong', () => {
  it.each([['Login', Login, 'Masuk'], ['LupaSandi', LupaSandi, 'Kirim tautan']])('%s', async (_n, Page, button) => {
    const f = stub(200, {})
    show(<Page />)
    expect(document.querySelector('form').noValidate).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: button }))
    expect(await screen.findByText('Isi emailmu dulu, mis. nama@sekolah.id.')).toBeTruthy()
    expect(f).not.toHaveBeenCalled()
  })
})

describe('Layout', () => {
  it('fokus pindah ke <main> saat rute berganti, bukan saat muat pertama', async () => {
    show(
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Link to="/lain">pergi</Link>} />
          <Route path="lain" element={<p>halaman lain</p>} />
        </Route>
      </Routes>,
    )
    expect(document.activeElement).toBe(document.body)
    await userEvent.click(screen.getByText('pergi'))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })
})

describe('teks dari guru', () => {
  it('<script> tampil sebagai teks', () => {
    const prompt = '<script>alert(1)</script> berapa v?'
    const { container } = show(<Result data={{ title: 'K', score: 0, passScore: 75, passed: false, results: [{ questionId: 1, type: 'numeric', prompt, options: [], answer: null, correctAnswer: '2', isCorrect: false, explanation: '<img src=x onerror=alert(1)>' }] }} />)
    expect(container.textContent).toContain(prompt)
    expect(container.querySelector('script, img')).toBeNull()
  })
})
