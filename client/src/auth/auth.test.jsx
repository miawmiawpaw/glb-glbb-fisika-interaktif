import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider, RequireRole } from './AuthContext.jsx'
import Login from '@/pages/Login.jsx'
import Daftar from '@/pages/Daftar.jsx'
import Verifikasi from '@/pages/Verifikasi.jsx'
import ResetSandi from '@/pages/ResetSandi.jsx'

const stub = (status, body) => {
  const f = vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => body })
  vi.stubGlobal('fetch', f)
  return f
}
const show = (el, url = '/') =>
  render(
    <StrictMode>
      <AuthProvider>
        <MemoryRouter initialEntries={[url]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={el} />
            <Route path="/login" element={<p>halaman login</p>} />
            <Route path="/progres" element={<p>halaman progres</p>} />
            <Route path="/guru" element={<p>halaman guru</p>} />
            <Route path="/admin" element={<p>halaman admin</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </StrictMode>,
  )

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('AuthContext', () => {
  it('user tersimpan tanpa token dianggap belum login', () => {
    localStorage.setItem('user', JSON.stringify({ role: 'siswa' }))
    show(<RequireRole roles={['siswa']}><p>rahasia</p></RequireRole>)
    expect(screen.queryByText('rahasia')).toBeNull()
    expect(screen.getByText('halaman login')).toBeTruthy()
  })
})

describe('Login', () => {
  it.each(['siswa:progres', 'guru:guru', 'admin:admin'])('redirect per peran %s', async (c) => {
    const [role, path] = c.split(':')
    stub(200, { token: 't', user: { role } })
    show(<Login />)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.id')
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'rahasia123')
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
    expect(await screen.findByText(`halaman ${path}`)).toBeTruthy()
    expect(localStorage.getItem('token')).toBe('t')
  })

  it('menampilkan pesan server saat gagal', async () => {
    stub(401, { error: 'Email atau kata sandi salah.' })
    show(<Login />)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.id')
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'salah123')
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Email atau kata sandi salah.')
  })
})

describe('Daftar', () => {
  it('menampilkan fields error per kolom', async () => {
    stub(400, { error: 'Data pendaftaran belum benar.', fields: { email: 'Format email tidak valid.', guardianConsent: 'Persetujuan wajib dicentang.' } })
    show(<Daftar />)
    await userEvent.click(screen.getByRole('button', { name: 'Daftar' }))
    expect(await screen.findByText('Format email tidak valid.')).toBeTruthy()
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Persetujuan wajib dicentang.')).toBeTruthy()
  })
})

describe('Verifikasi', () => {
  it('token sekali pakai hanya dikirim sekali walau StrictMode', async () => {
    const f = stub(200, { ok: true })
    show(<Verifikasi />, '/?token=abc')
    expect(await screen.findByText(/Akunmu sudah aktif/)).toBeTruthy()
    expect(f).toHaveBeenCalledTimes(1)
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ token: 'abc' })
  })

  it('tanpa token langsung gagal tanpa memanggil server', async () => {
    const f = stub(200, {})
    show(<Verifikasi />)
    expect(await screen.findByText(/Tautan tidak lengkap/)).toBeTruthy()
    expect(f).not.toHaveBeenCalled()
  })
})

describe('ResetSandi', () => {
  it('mengirim token + sandi baru', async () => {
    const f = stub(200, { ok: true })
    show(<ResetSandi />, '/?token=xyz')
    await userEvent.type(screen.getByLabelText('Kata sandi baru'), 'sandibaru1')
    await userEvent.click(screen.getByRole('button', { name: 'Simpan kata sandi' }))
    await waitFor(() => expect(screen.getByText(/Kata sandi sudah diganti/)).toBeTruthy())
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ token: 'xyz', password: 'sandibaru1' })
  })
})
