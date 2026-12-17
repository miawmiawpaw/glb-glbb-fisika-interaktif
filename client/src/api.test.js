import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api.js'

const reply = (status, body) =>
  vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => body })

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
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
