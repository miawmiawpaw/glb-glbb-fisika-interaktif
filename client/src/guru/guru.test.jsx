import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Guru from '@/pages/Guru.jsx'
import { downloadRecap } from './KelasTab.jsx'
import { uploadFile } from './MateriTab.jsx'

const res = (data, status = 200) => ({ ok: status < 400, status, json: async () => data, blob: async () => new Blob(['x']) })
const show = (tab, routes) => {
  const f = vi.fn(async (path, o = {}) => routes[`${o.method ?? 'GET'} ${path}`] ?? res({}, 404))
  vi.stubGlobal('fetch', f)
  render(<MemoryRouter initialEntries={[`/guru?tab=${tab}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Guru /></MemoryRouter>)
  return f
}
const putBody = async (f) => {
  const put = () => f.mock.calls.find(([, o]) => o?.method === 'PUT')
  await waitFor(() => expect(put()).toBeTruthy())
  return JSON.parse(put()[1].body)
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

it('soal: kunci tampil dengan koma, toleransi dikirim bertitik', async () => {
  const q = { id: 7, topicId: 1, topicSlug: 'glb', type: 'numeric', prompt: 'Berapa jarak?', options: null, answerKey: '2.5', tolerancePct: 1.5, explanation: 'x = vt', usedInAttempts: true }
  const f = show('soal', { 'GET /api/teacher/questions': res([q]), 'GET /api/topics': res([{ id: 1, title: 'GLB' }]), 'PUT /api/teacher/questions/7': res({ id: 8 }) })
  fireEvent.click(await screen.findByRole('button', { name: 'Edit soal: Berapa jarak?' }))
  expect(screen.getByText(/membuat versi baru/)).toBeTruthy()
  expect(screen.getByLabelText('Kunci jawaban').value).toBe('2,5')
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }))
  expect(await putBody(f)).toMatchObject({ answerKey: '2,5', tolerancePct: '1.5', topicId: 1, options: null })
})

it('kuis: menit dikirim sebagai detik, tanpa kelas = null', async () => {
  const quiz = { id: 3, topicId: 1, topicSlug: 'glb', title: 'Kuis GLB', timeLimitSec: 900, maxAttempts: 3, passScore: 75, shuffle: false, classId: null, questionIds: [7] }
  const f = show('kuis', { 'GET /api/teacher/quizzes': res([quiz]), 'GET /api/classes': res([]), 'PUT /api/teacher/quizzes/3': res({ id: 3 }) })
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Kuis GLB' }))
  fireEvent.change(screen.getByLabelText('Waktu (menit)'), { target: { value: '12,5' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }))
  expect(await putBody(f)).toMatchObject({ timeLimitSec: 750, classId: null, questionIds: [7] })
})

it('kuis: soal yang bukan buatan sendiri tetap tampil dan bisa dilepas', async () => {
  const quiz = { id: 3, topicId: 1, topicSlug: 'glb', title: 'Kuis GLB', timeLimitSec: 900, maxAttempts: 3, passScore: 75, shuffle: false, classId: null, questionIds: [7, 9] }
  const f = show('kuis', { 'GET /api/teacher/quizzes': res([quiz]), 'GET /api/classes': res([]), 'GET /api/teacher/questions': res([{ id: 7, topicSlug: 'glb', prompt: 'Soal sendiri' }]), 'PUT /api/teacher/quizzes/3': res({ id: 3 }) })
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Kuis GLB' }))
  fireEvent.click(await screen.findByRole('checkbox', { name: /Soal #9 bukan buatanmu/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }))
  expect((await putBody(f)).questionIds).toEqual([7])
})

it('form kotor: pindah tab dan kembali minta konfirmasi', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  show('materi', { 'GET /api/teacher/materials': res([]) })
  fireEvent.click(await screen.findByRole('button', { name: 'Materi baru' }))
  fireEvent.change(screen.getByLabelText('Judul'), { target: { value: 'Draf' } })
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Kuis' }), { button: 0 })
  fireEvent.click(screen.getByRole('button', { name: 'Kembali ke daftar' }))
  expect(confirm).toHaveBeenCalledTimes(2)
  expect(screen.getByLabelText('Judul').value).toBe('Draf')
  fireEvent.click(screen.getByRole('button', { name: 'Tambah bagian' }))
  fireEvent.click(screen.getByRole('button', { name: 'Hapus bagian 2' }))
  expect(screen.getByRole('button', { name: 'Hapus bagian 2' })).toBeTruthy()
  confirm.mockReturnValue(true)
  fireEvent.click(screen.getByRole('button', { name: 'Kembali ke daftar' }))
  expect(await screen.findByRole('button', { name: 'Materi baru' })).toBeTruthy()
})

it('kuis: kesempatan/ketuntasan kosong tidak terkirim', async () => {
  const quiz = { id: 3, topicId: 1, topicSlug: 'glb', title: 'Kuis GLB', timeLimitSec: 900, maxAttempts: 3, passScore: 75, shuffle: false, classId: null, questionIds: [7] }
  const f = show('kuis', { 'GET /api/teacher/quizzes': res([quiz]), 'GET /api/classes': res([]) })
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Kuis GLB' }))
  fireEvent.change(screen.getByLabelText('Kesempatan'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('Ketuntasan'), { target: { value: '' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }))
  expect(await screen.findByText('Kesempatan wajib diisi (1-10).')).toBeTruthy()
  expect(screen.getByText('Ketuntasan wajib diisi (0-100).')).toBeTruthy()
  expect(f.mock.calls.some(([, o]) => o?.method === 'PUT')).toBe(false)
})

it('kuis: kelas guru lain tidak melebar ke semua siswa tanpa konfirmasi', async () => {
  Element.prototype.scrollIntoView = () => {}
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const quiz = { id: 3, topicId: 1, topicSlug: 'glb', title: 'Kuis GLB', timeLimitSec: 900, maxAttempts: 3, passScore: 75, shuffle: false, classId: 99, questionIds: [7] }
  const f = show('kuis', { 'GET /api/teacher/quizzes': res([quiz]), 'GET /api/classes': res([]), 'PUT /api/teacher/quizzes/3': res({ id: 3 }) })
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Kuis GLB' }))
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Untuk kelas (opsional)' }), { key: 'Enter' })
  fireEvent.keyDown(await screen.findByRole('option', { name: 'Semua siswa' }), { key: 'Enter' })
  fireEvent.click(await screen.findByRole('button', { name: 'Simpan perubahan' }))
  expect(confirm).toHaveBeenCalledOnce()
  expect(f.mock.calls.some(([, o]) => o?.method === 'PUT')).toBe(false)
  confirm.mockReturnValue(true)
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }))
  expect((await putBody(f)).classId).toBe(null)
})

it('kelas: hapus 409 menampilkan pesan server', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  show('kelas', {
    'GET /api/classes': res([{ id: 2, name: 'XI IPA', code: 'ABC234', isActive: true, memberCount: 1 }]),
    'DELETE /api/classes/2': res({ error: 'Kelas ini masih punya kuis. Hapus atau pindahkan kuisnya dulu.' }, 409),
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Hapus XI IPA' }))
  expect((await screen.findByRole('alert')).textContent).toContain('masih punya kuis')
})

it('unggah dan unduh membawa token Bearer', async () => {
  localStorage.setItem('token', 't')
  const f = vi.fn(async () => res({ url: '/uploads/a.png', type: 'image' }))
  vi.stubGlobal('fetch', f)
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  await uploadFile(new File(['x'], 'a.png'))
  await downloadRecap(2, 'ABC234')
  expect(f.mock.calls.map(([, o]) => o.headers.Authorization)).toEqual(['Bearer t', 'Bearer t'])
  expect(click).toHaveBeenCalledOnce()
})
