import { useId, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, ChevronDown, Info, MonitorPlay } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Status, TopicNav, eyebrow, h1, simUrl, topics, useApi } from '@/content/shared.jsx'

function Example({ ex }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-bold text-primary"><h2>{ex.title}</h2></CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="max-w-xl leading-relaxed">{ex.story}</p>
        {ex.imageUrl && <img src={ex.imageUrl} alt={`Ilustrasi: ${ex.title}`} className="h-auto w-full max-w-xl rounded-xl border" />}
        <div className="bg-grid-mm max-w-xl rounded-xl border p-4">
          <h3 className="text-sm font-bold text-primary">Diketahui</h3>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 font-mono text-sm tabular-nums">
            {Object.entries(ex.known ?? {}).map(([k, v]) => (
              <div key={k} className="contents"><dt>{k}</dt><dd>= {v}</dd></div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="text-sm font-bold text-primary">Pertanyaan</h3>
          <p className="mt-1.5 max-w-xl leading-relaxed">{ex.question}</p>
        </div>
        {ex.simplification && (
          <aside className="flex max-w-xl gap-3 rounded-xl border bg-secondary p-4">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-primary">Penyederhanaan</h3>
              <p className="mt-1 text-sm leading-relaxed">{ex.simplification}</p>
            </div>
          </aside>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
            {open ? 'Sembunyikan Penyelesaian' : 'Lihat Penyelesaian'}
            <ChevronDown data-icon="inline-end" className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          </Button>
          <Button asChild variant="outline">
            <Link to={simUrl(ex.simType, ex.simParams)} aria-label={`Coba di Simulasi: ${ex.title}`}>
              <MonitorPlay data-icon="inline-start" /> Coba di Simulasi
            </Link>
          </Button>
        </div>
        <div id={id} hidden={!open}>
          {open && (
            <div className="max-w-xl rounded-xl border bg-muted/40 p-4">
              <h3 className="text-sm font-bold text-primary">Penyelesaian</h3>
              <ol className="mt-3 space-y-2">
                {ex.solution?.map((step, n) => (
                  <li key={n} className="flex gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground" aria-hidden="true">{n + 1}</span>
                    <span className="min-w-0 pt-0.5 font-mono text-sm leading-relaxed break-words tabular-nums">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function Contoh() {
  const { slug } = useParams()
  const { data, error } = useApi(`/examples?topic=${slug}`)
  return (
    <div className="space-y-6">
      <div>
        <p className={eyebrow}>Contoh soal · {topics.find(([s]) => s === slug)?.[1] ?? slug}</p>
        <h1 className={h1}>Contoh dari kehidupan sehari-hari</h1>
      </div>
      <TopicNav base="contoh" current={slug} />
      {!data ? <Status error={error} /> : data.length
        ? data.map((ex) => <Example key={ex.id} ex={ex} />)
        : <p className="text-sm text-muted-foreground">Belum ada contoh soal untuk topik ini.</p>}
      <Button asChild variant="outline">
        <Link to={`/materi/${slug}`}><BookOpen data-icon="inline-start" /> Kembali ke materi</Link>
      </Button>
    </div>
  )
}
