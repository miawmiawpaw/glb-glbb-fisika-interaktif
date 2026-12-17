import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, ListChecks, Repeat, Trophy } from 'lucide-react'
import { api } from '@/api.js'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import EmptyState from '@/components/EmptyState.jsx'
import { Skeleton } from '@/components/ui/skeleton'
import { Loading } from '@/content/shared.jsx'
import LoadError from '@/quiz/LoadError.jsx'
import { num, topicLabel } from '@/quiz/format.js'

export default function Kuis() {
  const navigate = useNavigate()
  const [quizzes, setQuizzes] = useState(null)
  const [error, setError] = useState(null)
  const [startError, setStartError] = useState('')
  const [starting, setStarting] = useState(null)
  const load = useCallback(() => {
    setError(null)
    api('/quizzes').then(setQuizzes, setError)
  }, [])
  useEffect(load, [load])

  async function start(q) {
    setStartError('')
    if (q.openAttemptId) return navigate(`/kuis/${q.openAttemptId}`)
    setStarting(q.id)
    try {
      const a = await api(`/quizzes/${q.id}/attempts`, { method: 'POST' })
      navigate(`/kuis/${a.id}`)
    } catch (e) {
      setStartError(e.message)
      setStarting(null)
    }
  }

  if (error) return <LoadError message={error.message} onRetry={load} />
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-primary">Kuis</h1>
        <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
          Waktu mulai berjalan begitu kamu menekan Mulai dan tidak berhenti walau halaman ditutup. Nilai tertinggi yang dicatat.
        </p>
      </div>
      {startError && <Alert variant="destructive" role="alert"><AlertDescription>{startError}</AlertDescription></Alert>}
      {!quizzes && (
        <Loading label="Memuat kuis…" className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </Loading>
      )}
      {quizzes?.length === 0 && <EmptyState icon={ListChecks} title="Belum ada kuis yang tersedia" action={{ label: 'Buka materi', to: '/materi/glb' }} />}
      <ul className="grid gap-4 md:grid-cols-2">
        {quizzes?.map((q) => {
          const info = [
            [ListChecks, 'Jumlah soal', `${q.questionCount} soal`],
            [Clock, 'Batas waktu', `${num(q.timeLimitSec / 60)} menit`],
            [Repeat, 'Sisa kesempatan', `${q.attemptsLeft} dari ${q.maxAttempts}`],
            [Trophy, 'Nilai tertinggi', q.bestScore == null ? 'Belum ada' : `${num(q.bestScore)} · ${q.bestScore >= q.passScore ? 'Tuntas' : 'Belum tuntas'}`],
          ]
          const none = !q.openAttemptId && q.attemptsLeft === 0
          const label = q.openAttemptId ? 'Lanjutkan' : none ? 'Kesempatan habis' : starting === q.id ? 'Menyiapkan…' : 'Mulai'
          return (
            <li key={q.id}>
              <Card className="h-full">
                <CardHeader>
                  <h2 className="type-h3 break-words text-primary">{q.title}</h2>
                  <p className="text-sm text-muted-foreground">{topicLabel[q.topic] ?? q.topic}</p>
                </CardHeader>
                <CardContent className="flex-1">
                  <dl className="space-y-2 text-sm">
                    {info.map(([Icon, dt, dd]) => (
                      <div key={dt} className="flex items-center gap-2">
                        <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        <dt className="text-muted-foreground">{dt}</dt>
                        <dd className="ml-auto text-right font-medium tabular-nums">{dd}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" disabled={none || starting != null || q.questionCount === 0} aria-label={`${label}: ${q.title}`} onClick={() => start(q)}>
                    {label}
                  </Button>
                </CardFooter>
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
