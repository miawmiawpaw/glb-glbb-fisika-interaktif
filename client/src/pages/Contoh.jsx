import { useId, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, ChevronDown, Info, Lightbulb, MonitorPlay } from 'lucide-react'
import { mediaUrl } from '@/api.js'
import EmptyState from '@/components/EmptyState.jsx'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { Status, TopicNav, h1, simUrl, useApi } from '@/content/shared.jsx'

// Foto per judul contoh bawaan (kredit: public/img/contoh/SUMBER.md); contoh lain memakai imageUrl atau placeholder.
const photos = {
  'Eskalator di pusat perbelanjaan': ['eskalator', 'Eskalator panjang di lorong stasiun'],
  'Kereta di rel lurus': ['kereta', 'Kereta listrik merah melaju di rel lurus'],
  'Sepeda motor di lampu hijau': ['motor', 'Pengendara sepeda motor berhelm melaju di jalan'],
  'Mangga jatuh dari pohon': ['mangga', 'Buah mangga tergantung di pohonnya'],
  'Tendangan bola di lapangan': ['tendangan', 'Pemain mengayunkan kaki untuk menendang bola di lapangan'],
  'Bola menggelinding dari tepi meja': ['bola-meja', 'Bola pingpong di dekat tepi meja'],
}

function Picture({ ex }) {
  const box = 'aspect-video w-full rounded-xl md:aspect-[4/3]'
  const photo = photos[ex.title]
  if (ex.imageUrl) return <img src={mediaUrl(ex.imageUrl)} alt={`Ilustrasi: ${ex.title}`} loading="lazy" className={`${box} bg-muted object-contain`} />
  if (photo) return <img src={`/img/contoh/${photo[0]}.webp`} alt={photo[1]} loading="lazy" className={`${box} object-cover shadow-md shadow-brand/15`} />
  return (
    <div className={`${box} flex items-center justify-center bg-gradient-to-br from-tint-blue to-tint-violet text-primary`} aria-hidden="true">
      <Lightbulb className="size-16" strokeWidth={1.5} />
    </div>
  )
}

function Example({ ex }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <Card className="grid items-start gap-y-6 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div className="px-(--card-spacing) md:pr-0">
        <Picture ex={ex} />
      </div>
      <CardContent className="min-w-0 space-y-6">
        <div className="space-y-2">
          <CardTitle className="text-primary"><h2>{ex.title}</h2></CardTitle>
          <p className="max-w-xl leading-relaxed">{ex.story}</p>
        </div>
        <div className="bg-grid-mm max-w-xl rounded-xl border p-4">
          <h3 className="text-primary">Diketahui</h3>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 font-mono text-sm tabular-nums">
            {Object.entries(ex.known ?? {}).map(([k, v]) => (
              <div key={k} className="contents"><dt>{k}</dt><dd>= {v}</dd></div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="text-primary">Pertanyaan</h3>
          <p className="mt-1.5 max-w-xl leading-relaxed">{ex.question}</p>
        </div>
        {ex.simplification && (
          <aside className="flex max-w-xl gap-3 rounded-xl border bg-accent p-4">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-primary">Penyederhanaan</h3>
              <p className="mt-1 leading-relaxed">{ex.simplification}</p>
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
              <h3 className="text-primary">Penyelesaian</h3>
              <ol className="mt-3 space-y-2">
                {ex.solution?.map((step, n) => (
                  <li key={n} className="flex gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm font-bold text-primary-foreground" aria-hidden="true">{n + 1}</span>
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
        <h1 className={h1}>Contoh dari kehidupan sehari-hari</h1>
      </div>
      <TopicNav base="contoh" current={slug} />
      {!data ? <Status error={error} /> : data.length
        ? data.map((ex) => <Example key={ex.id} ex={ex} />)
        : <EmptyState icon={Lightbulb} title="Belum ada contoh soal untuk topik ini" action={{ label: 'Kembali ke materi', to: `/materi/${slug}` }} />}
      {data?.length !== 0 && (
        <Button asChild variant="outline">
          <Link to={`/materi/${slug}`}><BookOpen data-icon="inline-start" /> Kembali ke materi</Link>
        </Button>
      )}
    </div>
  )
}
