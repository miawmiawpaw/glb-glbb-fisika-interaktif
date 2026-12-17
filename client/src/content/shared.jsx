import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/api.js'

export const topics = [['glb', 'GLB'], ['glbb', 'GLBB'], ['parabola', 'Parabola']]
export const simUrl = (type, params = {}) => `/simulasi/${type}?${new URLSearchParams(params)}`
export const h1 = 'text-primary' // ukuran & bobot dari type-h1 (index.css)

/** GET /api<path>; hasil diikat ke path-nya, jadi respons lama tidak tampil setelah path berubah. */
export function useApi(path) {
  const [state, setState] = useState({})
  useEffect(() => {
    if (!path) return
    let stale = false
    api(path).then(
      (data) => !stale && setState({ path, data }),
      (e) => !stale && setState({ path, error: e.status ? e.message : 'Tidak dapat terhubung ke server. Periksa koneksi, lalu muat ulang halaman.' }),
    )
    return () => { stale = true }
  }, [path])
  return state.path === path ? state : {}
}

export function Status({ error }) {
  return error
    ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p>
    : <p role="status" className="text-sm text-muted-foreground">Memuat…</p>
}

export function TopicNav({ base, current }) {
  return (
    <nav aria-label="Topik" className="grid max-w-md grid-cols-3 gap-1 rounded-lg bg-muted p-1">
      {topics.map(([slug, label]) => (
        <Link
          key={slug}
          to={`/${base}/${slug}`}
          aria-current={slug === current ? 'page' : undefined}
          className={`flex min-h-11 items-center justify-center rounded-md px-2 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/80 ${
            slug === current ? 'bg-background font-bold text-primary shadow-sm' : 'font-medium text-muted-foreground hover:text-foreground'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
