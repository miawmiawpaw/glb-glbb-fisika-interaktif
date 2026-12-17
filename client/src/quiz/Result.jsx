import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import CountUp from '@/components/CountUp.jsx'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { letter } from './format.js'

function show(r, value) {
  if (value == null || value === '') return 'Tidak dijawab'
  if (r.type !== 'mc') return String(value).replace('.', ',')
  const k = r.options.findIndex((o) => String(o.id) === String(value))
  return k < 0 ? String(value) : `${letter(k)}. ${r.options[k].text}`
}

export default function Result({ data, unsent = {} }) {
  const late = data.results.flatMap((r, i) => (r.questionId in unsent ? [[i + 1, r]] : []))
  const correct = data.results.filter((r) => r.isCorrect).length
  const Icon = data.passed ? CheckCircle2 : XCircle
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="border-b pb-5">
        <h1 className="text-primary">{data.title}</h1>
        <p className="mt-2 text-muted-foreground">Hasil kuis</p>
      </div>
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Nilai</p>
            <p className="font-mono text-5xl font-bold text-primary tabular-nums"><CountUp value={data.score} /></p>
          </div>
          <div className="space-y-1.5 sm:text-right">
            <p className={`flex items-center gap-2 text-lg font-bold sm:justify-end ${data.passed ? 'text-success' : 'text-destructive'}`}>
              <Icon className="size-6 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:duration-500" aria-hidden="true" /> {data.passed ? 'Tuntas' : 'Belum tuntas'}
            </p>
            <p className="text-sm text-muted-foreground">
              <span className="font-mono tabular-nums"><CountUp value={correct} format={(n) => Math.round(n)} /></span> dari <span className="font-mono tabular-nums">{data.results.length}</span> soal benar · nilai ketuntasan {data.passScore}
            </p>
          </div>
        </CardContent>
      </Card>
      {late.length > 0 && (
        <Alert role="alert">
          <AlertDescription>
            <p className="font-semibold">Jawaban ini tidak sempat terkirim sebelum kuis dinilai, jadi tidak ikut dihitung. Salinannya masih tersimpan di perangkat ini.</p>
            <ul className="mt-2 space-y-1">
              {late.map(([n, r]) => (
                <li key={r.questionId}>Soal {n}: <span className="font-medium break-words">{show(r, unsent[r.questionId])}</span></li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      <section className="space-y-5" aria-labelledby="pembahasan">
        <h2 id="pembahasan" className="text-primary">Jawaban & pembahasan</h2>
        {data.results.map((r, i) => (
          <Card key={r.questionId}>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base text-muted-foreground">Soal {i + 1}</h3>
                <Badge variant="outline" className={`motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-300 ${r.isCorrect ? 'border-success' : 'border-destructive'}`}>
                  {r.isCorrect ? <CheckCircle2 className="text-success" aria-hidden="true" /> : <XCircle className="text-destructive" aria-hidden="true" />}
                  {r.isCorrect ? 'Benar' : 'Salah'}
                </Badge>
              </div>
              <p className="leading-relaxed font-semibold break-words">{r.prompt}</p>
              <dl className="grid gap-2 sm:grid-cols-2">
                <div className="min-w-0 rounded-lg border p-3">
                  <dt className="text-sm text-muted-foreground">Jawabanmu</dt>
                  <dd className="mt-1 font-medium break-words">{show(r, r.answer)}</dd>
                </div>
                <div className="min-w-0 rounded-lg border bg-secondary p-3">
                  <dt className="text-sm text-muted-foreground">Jawaban benar</dt>
                  <dd className="mt-1 font-medium break-words">{show(r, r.correctAnswer)}</dd>
                </div>
              </dl>
              <div className="rounded-lg bg-muted p-3">
                <p className="text-sm font-bold text-muted-foreground">Pembahasan</p>
                <p className="mt-1 leading-relaxed break-words whitespace-pre-line">{r.explanation}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link to="/kuis">Kembali ke daftar kuis</Link></Button>
        <Button asChild variant="outline"><Link to="/progres">Lihat progres saya</Link></Button>
      </div>
    </div>
  )
}
