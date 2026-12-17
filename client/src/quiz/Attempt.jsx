// Tata letak mengikuti mockup yang disetujui: pages/design/MockKuis.jsx.
import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Check, Send } from 'lucide-react'
import { api } from '@/api.js'
import QuizTimer from '@/components/QuizTimer'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { createSaver } from './saver.js'
import { letter, topicLabel } from './format.js'

function McOptions({ q, i, value, onChange, disabled }) {
  return (
    <div role="radiogroup" aria-labelledby={`soal-${i}-teks`} className="grid gap-2.5">
      {q.options.map((o, k) => {
        const id = `soal-${i}-${k}`
        return (
          <label
            key={o.id}
            htmlFor={id}
            className="group flex min-h-11 cursor-pointer items-center gap-4 rounded-xl border-2 border-border bg-background px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-secondary/50 has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/80"
          >
            <input id={id} type="radio" name={`soal-${i}`} value={o.id} disabled={disabled} checked={value === String(o.id)} onChange={() => onChange(String(o.id))} className="peer sr-only" />
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-input font-mono text-sm font-bold text-muted-foreground peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">
              {letter(k)}
            </span>
            <span className="min-w-0 flex-1 text-[15px] font-medium break-words">{o.text}</span>
            <Check className="size-5 text-primary opacity-0 peer-checked:opacity-100" aria-hidden="true" />
          </label>
        )
      })}
    </div>
  )
}

function NumericAnswer({ i, value, onChange, disabled }) {
  return (
    <div className="max-w-xs space-y-1.5">
      <Label htmlFor={`soal-${i}-isian`} className="font-semibold">Jawaban</Label>
      <Input id={`soal-${i}-isian`} inputMode="text" autoComplete="off" maxLength={100} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} placeholder="mis. 12,5" aria-describedby={`soal-${i}-bantuan`} className="h-12 font-mono text-lg tabular-nums" />
      <p id={`soal-${i}-bantuan`} className="text-xs text-muted-foreground">Isi angkanya saja. Boleh pakai koma atau titik, mis. 12,5 atau 12.5</p>
    </div>
  )
}

const clock = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

export default function Attempt({ data, onDone }) {
  const { id, questions } = data
  const [saver] = useState(() => createSaver(id))
  const [answers, setAnswers] = useState(() => ({ ...data.answers, ...saver.pending() }))
  const [current, setCurrent] = useState(0)
  const [status, setStatus] = useState({}) // { savedAt } | { error }
  const [expired, setExpired] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [quiz, setQuiz] = useState(null)

  const save = useCallback(
    () =>
      saver.flush().then(
        (sent) => sent && setStatus({ savedAt: clock() }),
        (e) => {
          if (e.status === 409) return api(`/attempts/${id}`).then(onDone, () => {})
          setStatus({ error: e.message })
        },
      ),
    [saver, id, onDone],
  )

  useEffect(() => {
    save()
    const t = setInterval(save, 15000)
    window.addEventListener('online', save)
    return () => {
      clearInterval(t)
      window.removeEventListener('online', save)
    }
  }, [save])

  useEffect(() => {
    // Hanya pelengkap header; kuis tetap jalan bila gagal dimuat.
    api('/quizzes').then((list) => setQuiz(list.find((q) => q.id === data.quizId) ?? null), () => {})
  }, [data.quizId])

  const sending = useRef(false)
  const finish = useCallback(async () => {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setSubmitError('')
    try {
      // 409 = waktu di server sudah habis; submit tetap dipanggil untuk mengambil hasilnya.
      await saver.flush().catch((e) => { if (e.status !== 409) throw e })
      onDone(await api(`/attempts/${id}/submit`, { method: 'POST' }))
    } catch (e) {
      setSubmitError(e.message)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }, [saver, id, onDone])

  useEffect(() => {
    if (!expired) return
    finish()
    const t = setInterval(finish, 5000)
    return () => clearInterval(t)
  }, [expired, finish])

  const change = (qid) => (v) => {
    saver.set(qid, v)
    setAnswers((a) => ({ ...a, [qid]: v }))
  }
  const go = (i) => {
    if (i === current) return
    setCurrent(i)
    save()
  }

  const answered = (q) => (answers[q.id] ?? '').trim() !== ''
  const done = questions.filter(answered).length
  const empty = questions.flatMap((q, i) => (answered(q) ? [] : [i + 1]))

  const submit = (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full" disabled={busy}><Send data-icon="inline-start" /> {busy ? 'Mengumpulkan…' : 'Kumpulkan jawaban'}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kumpulkan jawaban sekarang?</DialogTitle>
          <DialogDescription>
            Kamu sudah menjawab {done} dari {questions.length} soal.
            {empty.length > 0 && <> Soal nomor {empty.join(', ')} belum dijawab.</>} Setelah dikumpulkan, jawaban tidak bisa diubah lagi.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Periksa lagi</Button></DialogClose>
          <DialogClose asChild><Button onClick={finish}>Ya, kumpulkan</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Kuis{quiz && ` · ${topicLabel[quiz.topic] ?? quiz.topic}`}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-primary md:text-3xl">{data.title}</h1>
          {quiz && <p className="mt-1 text-sm text-muted-foreground">Kesempatan ke-{quiz.attemptsUsed} dari {quiz.maxAttempts} · nilai ketuntasan {quiz.passScore}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className={cn("flex items-center gap-1.5 text-sm text-muted-foreground", !status.savedAt && "sr-only")} role="status">
            {status.savedAt && <><CheckCircle2 className="size-4 text-success" aria-hidden="true" /> Tersimpan otomatis {status.savedAt}</>}
          </p>
          <QuizTimer deadlineAt={data.deadlineAt} serverNow={data.serverNow} onExpire={() => setExpired(true)} />
        </div>
      </div>

      {(expired || status.error || submitError) && (
        <Alert role="alert">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription>
            {expired && <span className="font-semibold">Waktu habis. Jawabanmu sedang dikumpulkan. </span>}
            {submitError && !expired
              ? <span>{submitError} <span className="font-semibold">Kuis belum terkumpul.</span> Jawabanmu tersimpan di perangkat ini; klik Kumpulkan jawaban lagi.</span>
              : (submitError || status.error) && <span>{submitError || status.error} Jawabanmu tersimpan di perangkat ini dan akan dikirim ulang otomatis.</span>}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_288px]">
        <aside className="order-first lg:order-last lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="font-bold">Daftar soal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <nav aria-label="Navigasi soal">
                <ul className="grid grid-cols-6 gap-1.5">
                  {questions.map((q, i) => (
                    <li key={q.id}>
                      <a
                        href={`#soal-${i}`}
                        onClick={() => go(i)}
                        aria-current={i === current ? 'true' : undefined}
                        aria-label={`Soal ${i + 1}, ${answered(q) ? 'sudah dijawab' : 'belum dijawab'}`}
                        className={cn(
                          'relative flex aspect-square items-center justify-center rounded-lg border-2 font-mono text-sm font-bold tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/80 pointer-coarse:min-h-11',
                          answered(q) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background text-foreground hover:border-primary/50',
                          i === current && 'ring-3 ring-orange-ink ring-offset-2',
                        )}
                      >
                        {i + 1}
                        {answered(q) && <Check className="absolute top-0.5 right-0.5 size-3" strokeWidth={3} aria-hidden="true" />}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li className="flex items-center gap-2"><span className="size-3.5 rounded bg-primary" aria-hidden="true" /> Sudah dijawab (bertanda centang)</li>
                <li className="flex items-center gap-2"><span className="size-3.5 rounded border-2 border-input" aria-hidden="true" /> Belum dijawab</li>
                <li className="flex items-center gap-2"><span className="size-3.5 rounded ring-2 ring-orange-ink" aria-hidden="true" /> Sedang dibuka</li>
              </ul>
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm"><span>Terjawab</span><span className="font-mono font-bold tabular-nums">{done} / {questions.length}</span></div>
                <Progress value={(done / questions.length) * 100} aria-label="Soal terjawab" />
              </div>
              <div className="hidden lg:block">{submit}</div>
            </CardContent>
          </Card>
        </aside>

        <div className="min-w-0 space-y-5">
          {questions.map((q, i) => (
            <Card key={q.id} id={`soal-${i}`} onFocus={() => go(i)} className={cn('scroll-mt-24', i === current && 'ring-2 ring-primary/30')}>
              <CardContent className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-xs font-bold tracking-wide text-muted-foreground uppercase">Soal {i + 1} dari {questions.length}</p>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{q.type === 'mc' ? 'Pilihan ganda' : 'Isian angka'}</span>
                </div>
                <p id={`soal-${i}-teks`} className="text-lg leading-relaxed font-semibold break-words text-foreground">{q.prompt}</p>
                {q.type === 'mc'
                  ? <McOptions q={q} i={i} value={answers[q.id]} onChange={change(q.id)} disabled={expired || busy} />
                  : <NumericAnswer i={i} value={answers[q.id] ?? ''} onChange={change(q.id)} disabled={expired || busy} />}
              </CardContent>
            </Card>
          ))}
          <div className="lg:hidden">{submit}</div>
        </div>
      </div>
    </div>
  )
}
