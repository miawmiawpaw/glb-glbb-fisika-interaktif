export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

const OFFLINE = 'Tidak dapat terhubung ke server. Periksa koneksi internetmu, lalu coba lagi.'

const base = () => (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

export const apiUrl = (path) => `${base()}/api${path}`

export const mediaUrl = (url) => (typeof url === 'string' && url.startsWith('/uploads/') ? `${base()}${url}` : url)

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = localStorage.getItem('token')
  if (token) headers.Authorization = `Bearer ${token}`
  let res
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, OFFLINE)
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Hanya bila token itu masih yang aktif: balasan telat tidak boleh mengeluarkan sesi baru.
    if (res.status === 401 && token && localStorage.getItem('token') === token) window.dispatchEvent(new Event('auth:expired'))
    const gateway = [502, 503, 504].includes(res.status) && !data.error
    throw new ApiError(res.status, gateway ? OFFLINE : data.error || 'Terjadi kesalahan.', data.fields)
  }
  return data
}
