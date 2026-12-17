import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '@/api.js'
import { AuthShell, errorText } from '@/auth/AuthShell.jsx'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export default function Verifikasi() {
  const token = useSearchParams()[0].get('token')
  const [state, setState] = useState(token ? { status: 'loading' } : { status: 'error', message: 'Tautan tidak lengkap. Buka lagi tautan dari emailmu.' })
  // Token sekali pakai: jangan kirim dua kali saat StrictMode menjalankan effect ulang.
  const sent = useRef(false)
  useEffect(() => {
    if (!token || sent.current) return
    sent.current = true
    api('/auth/verify', { method: 'POST', body: { token } }).then(
      () => setState({ status: 'ok' }),
      (e) => setState({ status: 'error', message: errorText(e) }),
    )
  }, [token])

  return (
    <AuthShell title="Verifikasi akun">
      <div role="status" aria-live="polite" className="space-y-4">
        {state.status === 'loading' && <><span className="sr-only">Sebentar, lagi ngecek tautanmu…</span><Skeleton className="h-6 w-3/4" /><Skeleton className="h-11 w-full" /></>}
        {state.status === 'ok' && <p className="text-success">Akunmu sudah aktif. Sekarang kamu bisa masuk.</p>}
        {state.status === 'error' && <p className="text-destructive">{state.message}</p>}
      </div>
      {state.status !== 'loading' && (
        <Button asChild size="lg" className="w-full"><Link to="/login">Ke halaman masuk</Link></Button>
      )}
    </AuthShell>
  )
}
