import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, apiUrl, ApiError, mediaUrl } from './api.js'

const reply = (status, body) =>
  vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => body })

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('api', () => {
  it('melempar ApiError dengan status & fields', async () => {
    vi.stubGlobal('fetch', reply(400, { error: 'Waktu harus lebih dari 0.', fields: { t: 'Waktu harus lebih dari 0.' } }))
    const err = await api('/x', { method: 'POST', body: { t: 0 } }).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(400)
    expect(err.message).toBe('Waktu harus lebih dari 0.')
    expect(err.fields).toEqual({ t: 'Waktu harus lebih dari 0.' })
  })

  it('menambahkan header Authorization dan mengembalikan null untuk 204', async () => {
    localStorage.setItem('token', 'abc')
    const f = reply(204)
    vi.stubGlobal('fetch', f)
    expect(await api('/auth/me')).toBeNull()
    expect(f.mock.calls[0][0]).toBe('/api/auth/me')
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
  })
})

describe('pemetaan error', () => {
  it.each([
    ['fetch gagal', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')), 0],
    ['proxy 502', reply(502, {}), 502],
    ['proxy 504', reply(504, {}), 504],
  ])('%s -> ApiError berbahasa Indonesia', async (_, f, status) => {
    vi.stubGlobal('fetch', f)
    const err = await api('/x').catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(status)
    expect(err.message).toBe('Tidak dapat terhubung ke server. Periksa koneksi internetmu, lalu coba lagi.')
  })

  it('401 dengan token memicu auth:expired', async () => {
    const seen = vi.fn()
    window.addEventListener('auth:expired', seen)
    vi.stubGlobal('fetch', reply(401, { error: 'Silakan login terlebih dahulu.' }))
    await api('/x').catch(() => {})
    expect(seen).not.toHaveBeenCalled()
    localStorage.setItem('token', 'abc')
    await api('/x').catch(() => {})
    expect(seen).toHaveBeenCalledTimes(1)
    window.removeEventListener('auth:expired', seen)
  })

  it('401 dari token lama tidak mengeluarkan sesi baru', async () => {
    const seen = vi.fn()
    window.addEventListener('auth:expired', seen)
    localStorage.setItem('token', 'lama')
    vi.stubGlobal('fetch', vi.fn(async () => {
      localStorage.setItem('token', 'baru')
      return { status: 401, ok: false, json: async () => ({}) }
    }))
    await api('/x').catch(() => {})
    expect(seen).not.toHaveBeenCalled()
    window.removeEventListener('auth:expired', seen)
  })
})

describe('apiUrl & mediaUrl', () => {
  it('tanpa VITE_API_URL memakai path relatif', () => {
    vi.stubEnv('VITE_API_URL', '')
    expect(apiUrl('/auth/me')).toBe('/api/auth/me')
    expect(mediaUrl('/uploads/a.png')).toBe('/uploads/a.png')
    expect(mediaUrl('/img/contoh/kereta.webp')).toBe('/img/contoh/kereta.webp')
  })

  it('dengan VITE_API_URL memangkas garis miring akhir dan hanya awali /uploads/', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com/')
    expect(apiUrl('/auth/me')).toBe('https://api.example.com/api/auth/me')
    expect(mediaUrl('/uploads/a.png')).toBe('https://api.example.com/uploads/a.png')
    expect(mediaUrl('/img/contoh/kereta.webp')).toBe('/img/contoh/kereta.webp')
    expect(mediaUrl(null)).toBeNull()
  })
})
