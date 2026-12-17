import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthContext.jsx'
import Admin from '@/pages/Admin.jsx'

const res = (data, status = 200) => ({ ok: status < 400, status, json: async () => data })
const users = [
  { id: 1, name: 'Saya', email: 'admin@x.id', role: 'admin', isVerified: true, isActive: true },
  { id: 2, name: 'Budi', email: 'budi@x.id', role: 'siswa', isVerified: true, isActive: true },
]
const show = (routes = {}, tab = 'pengguna') => {
  localStorage.setItem('token', 't')
  localStorage.setItem('user', JSON.stringify(users[0]))
  const all = { 'GET /api/admin/users': res(users), ...routes }
  const f = vi.fn(async (path, o = {}) => all[`${o.method ?? 'GET'} ${path}`] ?? res({}, 404))
  vi.stubGlobal('fetch', f)
  render(<MemoryRouter initialEntries={[`/admin?tab=${tab}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><AuthProvider><Admin /></AuthProvider></MemoryRouter>)
  return f
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear() })

it('nonaktifkan hanya terkirim setelah dikonfirmasi; akun sendiri tanpa aksi', async () => {
  const f = show({ 'PATCH /api/admin/users/2': res({ id: 2 }) })
  fireEvent.click(await screen.findByRole('button', { name: 'Nonaktifkan Budi' }))
  expect(screen.queryByRole('button', { name: 'Nonaktifkan Saya' })).toBeNull()
  expect(f.mock.calls.some(([, o]) => o?.method === 'PATCH')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }))
  await waitFor(() => expect(f.mock.calls.find(([, o]) => o?.method === 'PATCH')?.[1].body).toBe('{"isActive":false}'))
})

it('galat 409 tampil di dialog', async () => {
  show({ 'PATCH /api/admin/users/2': res({ error: 'Admin aktif terakhir.' }, 409) })
  fireEvent.click(await screen.findByRole('button', { name: 'Nonaktifkan Budi' }))
  fireEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Admin aktif terakhir.')
})

it('cari mengirim q ter-encode', async () => {
  const f = show({ 'GET /api/admin/users?q=a%26b': res([]) })
  await screen.findByText('Budi')
  fireEvent.change(screen.getByLabelText('Cari nama atau email'), { target: { value: 'a&b' } })
  fireEvent.click(screen.getByRole('button', { name: 'Cari' }))
  expect(await screen.findByText(/Tidak ada pengguna yang cocok/)).toBeTruthy()
  expect(f.mock.calls.some(([p]) => p === '/api/admin/users?q=a%26b')).toBe(true)
})

it('buat guru menampilkan error per kolom', async () => {
  show({ 'POST /api/admin/users': res({ error: 'x', fields: { email: 'Email sudah terdaftar.' } }, 409) })
  fireEvent.click(await screen.findByRole('button', { name: 'Buat akun guru' }))
  fireEvent.click(screen.getByRole('button', { name: 'Buat akun' }))
  expect(await screen.findByText('Email sudah terdaftar.')).toBeTruthy()
})

it('log aktivitas berlabel Indonesia', async () => {
  show({ 'GET /api/admin/logs': res([{ id: 1, action: 'role_change', target: 'user:2 siswa->guru', createdAt: '2026-12-17T03:00:00Z', user: null }]) }, 'log')
  expect(await screen.findByText('Ubah peran')).toBeTruthy()
  expect(screen.getByText('Pengguna #2: Siswa → Guru')).toBeTruthy()
})

it('buat guru mengosongkan filter pencarian', async () => {
  show({ 'GET /api/admin/users?q=zzz': res([]), 'POST /api/admin/users': res({ id: 3 }, 201) })
  await screen.findByText('Budi')
  fireEvent.change(screen.getByLabelText('Cari nama atau email'), { target: { value: 'zzz' } })
  fireEvent.click(screen.getByRole('button', { name: 'Cari' }))
  await screen.findByText(/Tidak ada pengguna yang cocok/)
  fireEvent.click(screen.getByRole('button', { name: 'Buat akun guru' }))
  fireEvent.click(screen.getByRole('button', { name: 'Buat akun' }))
  expect(await screen.findByText('Budi')).toBeTruthy()
  expect(screen.getByLabelText('Cari nama atau email').value).toBe('')
})
