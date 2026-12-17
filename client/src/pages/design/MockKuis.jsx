// Mockup statis pengerjaan kuis (data dummy, belum terhubung API).
import { useState } from 'react'
import { CheckCircle2, Check, Send } from 'lucide-react'
import QuizTimer from '@/components/QuizTimer'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const questions = [
  { type: 'mc', prompt: 'Sebuah mobil bergerak dengan kecepatan tetap 20 m/s. Jarak yang ditempuh mobil selama 15 s adalah …', options: ['35 m', '150 m', '300 m', '1,33 m'], answer: '2' },
  { type: 'numeric', prompt: 'Sebuah mobil mula-mula diam, lalu dipercepat 2,5 m/s² selama 3 s. Berapa jarak yang ditempuh mobil?', unit: 'm', answer: '11,25' },
  { type: 'mc', prompt: 'Grafik v–t yang berupa garis lurus miring ke bawah menunjukkan bahwa benda …', options: ['bergerak dengan kecepatan tetap', 'diperlambat secara beraturan', 'diam di tempat', 'dipercepat tidak beraturan'], answer: '1' },
  { type: 'numeric', prompt: 'Kereta dengan kecepatan awal 30 m/s mengerem dengan perlambatan 0,125 m/s². Berapa lama waktu yang diperlukan sampai kereta berhenti?', unit: 's', answer: '' },
  { type: 'mc', prompt: 'Pada GLBB dengan percepatan positif, jarak yang ditempuh benda tiap detik …', options: ['selalu sama', 'makin kecil', 'makin besar', 'nol'], answer: '2' },
  { type: 'mc', prompt: 'Satuan percepatan dalam SI adalah …', options: ['m/s', 'm/s²', 'm²/s', 's/m'], answer: '' },
]

const letters = ['A', 'B', 'C', 'D']

function McOptions({ q, i, value, onChange }) {
  return (
    <div role="radiogroup" aria-labelledby={`soal-${i}-teks`} className="grid gap-2.5">
      {q.options.map((o, k) => {
        const id = `soal-${i}-${k}`
        return (
          <label
            key={k}
            htmlFor={id}
            className="group flex cursor-pointer items-center gap-4 rounded-xl border-2 border-border bg-background px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-secondary/50 has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/80"
          >
            <input id={id} type="radio" name={`soal-${i}`} value={k} checked={value === String(k)} onChange={() => onChange(String(k))} className="peer sr-only" />
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-input font-mono text-sm font-bold text-muted-foreground peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">
              {letters[k]}
            </span>
            <span className="flex-1 text-[15px] font-medium">{o}</span>
            <Check className="size-5 text-primary opacity-0 peer-checked:opacity-100" aria-hidden="true" />
          </label>
        )
      })}
    </div>
  )
}

function NumericAnswer({ q, i, value, onChange }) {
  return (
    <div className="max-w-xs space-y-1.5">
      <Label htmlFor={`soal-${i}-isian`} className="font-semibold">Jawaban ({q.unit})</Label>
      <div className="relative">
        <Input id={`soal-${i}-isian`} inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} placeholder="mis. 12,5" aria-describedby={`soal-${i}-bantuan`} className="h-12 pr-14 font-mono text-lg tabular-nums" />
        <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center rounded-r-lg border-l bg-muted px-4 font-mono text-sm text-muted-foreground">{q.unit}</span>
      </div>
      <p id={`soal-${i}-bantuan`} className="text-xs text-muted-foreground">Boleh pakai koma atau titik, mis. 12,5 atau 12.5</p>
    </div>
  )
}

export default function MockKuis() {
  const [answers, setAnswers] = useState(questions.map((q) => q.answer))
  const set = (i) => (v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))
  const done = answers.filter((a) => a !== '').length
  const empty = answers.map((a, i) => (a === '' ? i + 1 : null)).filter(Boolean)
  const current = 2

  const submit = (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full"><Send data-icon="inline-start" /> Kumpulkan jawaban</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kumpulkan jawaban sekarang?</DialogTitle>
          <DialogDescription>
            Kamu sudah menjawab {done} dari {questions.length} soal.
            {empty.length > 0 && <> Soal nomor {empty.join(' dan ')} belum dijawab.</>} Setelah dikumpulkan, jawaban tidak bisa diubah lagi.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Periksa lagi</Button></DialogClose>
          <Button>Ya, kumpulkan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div>
          <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Kuis · GLBB</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-primary md:text-3xl">Latihan GLBB 1</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kesempatan ke-1 dari 3 · nilai ketuntasan 75</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" /> Tersimpan otomatis 14.32
          </p>
          <QuizTimer seconds={767} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_288px]">
        <aside className="order-first lg:order-last lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="font-bold">Daftar soal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <nav aria-label="Navigasi soal">
                <ul className="grid grid-cols-6 gap-1.5">
                  {questions.map((_, i) => {
                    const answered = answers[i] !== ''
                    return (
                      <li key={i}>
                        <a
                          href={`#soal-${i}`}
                          aria-current={i === current ? 'true' : undefined}
                          aria-label={`Soal ${i + 1}, ${answered ? 'sudah dijawab' : 'belum dijawab'}`}
                          className={cn(
                            'relative flex aspect-square items-center justify-center rounded-lg border-2 font-mono text-sm font-bold tabular-nums transition-colors',
                            answered ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background text-foreground hover:border-primary/50',
                            i === current && 'ring-3 ring-orange-ink ring-offset-2',
                          )}
                        >
                          {i + 1}
                          {answered && <Check className="absolute top-0.5 right-0.5 size-3" strokeWidth={3} aria-hidden="true" />}
                        </a>
                      </li>
                    )
                  })}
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

        <div className="space-y-5">
          {questions.map((q, i) => (
            <Card key={i} id={`soal-${i}`} className={cn('scroll-mt-24', i === current && 'ring-2 ring-primary/30')}>
              <CardContent className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-xs font-bold tracking-wide text-muted-foreground uppercase">Soal {i + 1} dari {questions.length}</p>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{q.type === 'mc' ? 'Pilihan ganda' : 'Isian angka'}</span>
                </div>
                <p id={`soal-${i}-teks`} className="text-lg leading-relaxed font-semibold text-foreground">{q.prompt}</p>
                {q.type === 'mc' ? <McOptions q={q} i={i} value={answers[i]} onChange={set(i)} /> : <NumericAnswer q={q} i={i} value={answers[i]} onChange={set(i)} />}
              </CardContent>
            </Card>
          ))}
          <div className="lg:hidden">{submit}</div>
        </div>
      </div>
    </div>
  )
}
