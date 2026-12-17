import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { BookCheck, BookOpen, CheckCircle2, ClipboardList, Trophy, Users, XCircle } from 'lucide-react'
import { api } from '@/api.js'
import CountUp from '@/components/CountUp.jsx'
import EmptyState from '@/components/EmptyState.jsx'
import StatCard from '@/components/StatCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Loading } from '@/content/shared.jsx'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import LoadError from '@/quiz/LoadError.jsx'
import { dateTime, num, topicLabel } from '@/quiz/format.js'

const whole = (n) => num(Math.round(n))
const link = 'inline-flex min-h-11 items-center rounded font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/80'

function Kelas() {
  const [classes, setClasses] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => api('/me/classes').then((c) => { setClasses(c); setLoadError('') }, (e) => setLoadError(e.message)), [])
  useEffect(() => void load(), [load])

  async function join(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    if (!code.trim()) return setError('Isi kode kelas 6 karakter dari gurumu.')
    setBusy(true)
    try {
      const c = await api('/classes/join', { method: 'POST', body: { code } })
      setMessage(`Kamu tergabung di kelas ${c.name}.`)
      setCode('')
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader><h2 className="text-primary">Kelas saya</h2></CardHeader>
      <CardContent className="space-y-5">
        {!classes && loadError && <p role="alert" className="text-sm text-destructive">{loadError}</p>}
        {!classes && !loadError && <Loading label="Memuat kelas…"><Skeleton className="h-16 w-full" /></Loading>}
        {classes?.length === 0 && <EmptyState icon={Users} title="Kamu belum bergabung di kelas mana pun" className="px-4 py-6" action={{ label: 'Masukkan kode kelas', onClick: () => document.getElementById('kode-kelas')?.focus() }} />}
        {classes?.length > 0 && (
          <ul className="space-y-2">
            {classes.map((c) => (
              <li key={c.id} className="rounded-lg border p-3 text-sm">
                <span className="font-semibold break-words">{c.name}</span>
                <span className="block text-sm text-muted-foreground">Guru: {c.teacherName}</span>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={join} noValidate className="space-y-1.5">
          <Label htmlFor="kode-kelas" className="font-semibold">Gabung kelas</Label>
          <div className="flex gap-2">
            <Input id="kode-kelas" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!error} aria-describedby="kode-kelas-info" className="min-w-0 font-mono uppercase" />
            <Button type="submit" disabled={busy}>Gabung</Button>
          </div>
          <div id="kode-kelas-info" aria-live="polite" className="text-sm">
            {error
              ? <p className="text-destructive">{error}</p>
              : message
                ? <p className="text-success">{message}</p>
                : <p className="text-muted-foreground">Kode 6 karakter dari gurumu, mis. AB23CD.</p>}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export default function Progres() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [resume] = useState(() => sessionStorage.getItem('resumeAttempt'))
  const load = useCallback(() => {
    setError(null)
    Promise.all([api('/progress'), api('/me/history')]).then(([materials, history]) => setData({ materials, history }), setError)
  }, [])
  useEffect(() => {
    if (resume) sessionStorage.removeItem('resumeAttempt')
    else load()
  }, [resume, load])

  // Login siswa mendarat di sini; bila sesi putus di tengah kuis, kembali ke kuisnya.
  if (resume && /^\d+$/.test(resume)) return <Navigate to={`/kuis/${resume}`} replace />
  if (error) return <LoadError message={error.message} onRetry={load} />
  if (!data) return (
    <Loading label="Memuat progres…" className="space-y-6">
      <Skeleton className="h-10 w-56" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((n) => <Skeleton key={n} className="h-28 rounded-xl" />)}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </Loading>
  )

  const { materials, history } = data
  const completed = materials.filter((m) => m.completedAt).length
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-primary">Progres Saya</h1>
        <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">Materi yang sudah kamu pelajari dan riwayat nilai kuismu.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={BookCheck} label="Materi selesai" value={<CountUp value={completed} format={whole} />} hint={`dari ${materials.length} materi yang pernah dibuka`} />
        <StatCard icon={ClipboardList} label="Kuis dikerjakan" value={<CountUp value={history.length} format={whole} />} hint="percobaan yang sudah dinilai" />
        <StatCard icon={Trophy} label="Nilai tertinggi" value={history.length ? <CountUp value={Math.max(...history.map((h) => h.score))} /> : '–'} hint={history.length ? 'dari semua percobaan' : 'belum ada nilai'} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader><h2 className="text-primary">Riwayat nilai kuis</h2></CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <EmptyState icon={ClipboardList} title="Belum ada kuis yang selesai" action={{ label: 'Kerjakan kuis', to: '/kuis' }} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kuis</TableHead>
                      <TableHead className="text-right">Nilai</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Dikumpulkan</TableHead>
                      <TableHead><span className="sr-only">Aksi</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((h) => (
                      <TableRow key={h.attemptId}>
                        <TableCell className="font-medium">{h.title}</TableCell>
                        <TableCell className="text-right font-mono font-bold tabular-nums">{num(h.score)}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1.5 ${h.passed ? 'text-success' : 'text-destructive'}`}>
                            {h.passed ? <CheckCircle2 className="size-4" aria-hidden="true" /> : <XCircle className="size-4" aria-hidden="true" />}
                            {h.passed ? 'Tuntas' : 'Belum tuntas'}
                          </span>
                        </TableCell>
                        <TableCell>{dateTime(h.submittedAt)}</TableCell>
                        <TableCell>
                          <Link to={`/kuis/${h.attemptId}`} className={link} aria-label={`Pembahasan ${h.title}, ${dateTime(h.submittedAt)}`}>Pembahasan</Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><h2 className="text-primary">Materi</h2></CardHeader>
            <CardContent>
              {materials.length === 0 ? (
                <EmptyState icon={BookOpen} title="Belum ada materi yang dibuka" action={{ label: 'Mulai dari GLB', to: '/materi/glb' }} />
              ) : (
                <ul className="divide-y">
                  {materials.map((m) => (
                    <li key={m.materialId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                      <div className="min-w-0">
                        <p className="font-medium break-words">{m.title}</p>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          {topicLabel[m.topicSlug] ?? m.topicSlug} ·
                          {m.completedAt ? <><CheckCircle2 className="size-3.5 text-success" aria-hidden="true" /> Selesai</> : ` Terakhir di bagian ${m.lastSection + 1}`}
                        </p>
                      </div>
                      <Link to={`/materi/${m.topicSlug}?m=${m.materialId}`} className={link} aria-label={`${m.completedAt ? 'Buka lagi' : 'Lanjutkan'} ${m.title}`}>{m.completedAt ? 'Buka lagi' : 'Lanjutkan'}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
        <Kelas />
      </div>
    </div>
  )
}
