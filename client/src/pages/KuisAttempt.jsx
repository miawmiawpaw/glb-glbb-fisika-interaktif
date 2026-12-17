import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { api } from '@/api.js'
import { RequireRole, useAuth } from '@/auth/AuthContext.jsx'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Attempt from '@/quiz/Attempt.jsx'
import Result from '@/quiz/Result.jsx'
import LoadError from '@/quiz/LoadError.jsx'
import { unsentAnswers } from '@/quiz/saver.js'

function SessionExpired({ id }) {
  // Dibaca Progres (tujuan setelah login siswa) untuk kembali ke percobaan ini.
  useEffect(() => sessionStorage.setItem('resumeAttempt', id), [id])
  return (
    <Card className="mx-auto max-w-md">
      <CardContent className="space-y-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-primary md:text-3xl">Sesi berakhir, silakan login ulang</h1>
        <p role="alert" className="leading-relaxed text-muted-foreground">
          Jawaban yang belum terkirim tersimpan di perangkat ini. Setelah masuk lagi, kamu akan kembali ke kuis ini. Waktu kuis tetap berjalan.
        </p>
        <Button asChild size="lg" className="w-full"><Link to="/login">Masuk lagi</Link></Button>
      </CardContent>
    </Card>
  )
}

function Loaded({ id }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const load = useCallback(() => {
    setError(null)
    api(`/attempts/${id}`).then(setData, setError)
  }, [id])
  useEffect(load, [load])
  const unsent = useMemo(() => (data?.submittedAt ? unsentAnswers(id, data.results) : null), [data, id])
  useEffect(() => {
    if (!unsent) return
    // Cadangan hanya boleh hilang bila semua nilainya sudah ada di server.
    if (!Object.keys(unsent).length) localStorage.removeItem(`attempt:${id}`)
    window.scrollTo?.(0, 0)
  }, [unsent, id])

  if (error) return <LoadError message={error.message} onRetry={load} />
  if (!data) return <p role="status" className="text-muted-foreground">Memuat kuis…</p>
  return data.submittedAt ? <Result data={data} unsent={unsent} /> : <Attempt data={data} onDone={setData} />
}

export default function KuisAttempt() {
  const { attemptId } = useParams()
  const { user, expired } = useAuth()
  if (!user) return expired ? <SessionExpired id={attemptId} /> : <Navigate to="/login" replace />
  return <RequireRole roles={['siswa']}><Loaded key={attemptId} id={attemptId} /></RequireRole>
}
