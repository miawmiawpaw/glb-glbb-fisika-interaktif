import { useEffect, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Lightbulb, MonitorPlay, Target } from 'lucide-react'
import { api, mediaUrl } from '@/api.js'
import { useAuth } from '@/auth/AuthContext.jsx'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import EmptyState from '@/components/EmptyState.jsx'
import MotionDemo from '@/content/MotionDemo.jsx'
import { Status, TopicNav, h1, simUrl, topics, useApi } from '@/content/shared.jsx'

function Media({ type, url, alt, captions_url }) {
  const src = mediaUrl(url)
  const cap = mediaUrl(captions_url)
  return (
    <figure className="space-y-2">
      {type === 'image' && <img src={src} alt={alt} className="h-auto w-full rounded-xl border" />}
      {type === 'audio' && <audio controls preload="metadata" src={src} aria-label={alt} className="w-full" />}
      {type === 'video' && (
        <video controls playsInline preload="metadata" src={src} crossOrigin={cap && /^https?:\/\//.test(cap) ? 'anonymous' : undefined} aria-label={alt} className="aspect-video w-full rounded-xl border bg-muted">
          {cap && <track kind="captions" src={cap} srcLang="id" label="Bahasa Indonesia" default />}
        </video>
      )}
      {alt && <figcaption className="text-sm text-muted-foreground">{alt}</figcaption>}
    </figure>
  )
}

export default function Materi() {
  const { slug } = useParams()
  const [query, setQuery] = useSearchParams()
  const topic = useApi(`/topics/${encodeURIComponent(slug)}`)
  const list = topic.data?.materials ?? []
  const id = (list.find((m) => String(m.id) === query.get('m')) ?? list[0])?.id
  const material = useApi(id ? `/materials/${id}` : null)
  const examples = useApi(`/examples?topic=${encodeURIComponent(slug)}`)

  const siswa = useAuth()?.user?.role === 'siswa'
  // ?m hanya pemecah cache useApi: progres diambil ulang tiap ganti materi.
  const progress = useApi(siswa && id ? `/progress?m=${id}` : null)
  const saved = progress.data?.find((p) => p.materialId === id)?.lastSection ?? 0
  const ready = !siswa || progress.data || progress.error

  const sections = material.data?.sections ?? []
  const asked = query.has('bagian') ? (parseInt(query.get('bagian'), 10) || 1) - 1 : saved
  const i = Math.min(Math.max(asked, 0), Math.max(sections.length - 1, 0))
  const section = sections[i]
  // Jangan menimpa progres tersimpan dengan bagian 1 bila progresnya gagal dimuat.
  const track = siswa && section && (progress.data || query.has('bagian'))
  const count = sections.length
  useEffect(() => {
    if (!track) return
    api('/progress', { method: 'PUT', body: { materialId: id, lastSection: i, completed: i === count - 1 } }).catch(() => {})
  }, [track, id, i, count])
  const heading = useRef(null)
  const moved = useRef(false)
  useEffect(() => {
    // Hanya setelah siswa berpindah bagian, bukan saat halaman pertama dibuka.
    if (moved.current) heading.current?.focus()
    moved.current = false
  }, [i])
  const go = (n) => {
    moved.current = true
    setQuery((q) => {
      q.set('bagian', n + 1)
      return q
    })
  }

  if (!topic.data) return <Status error={topic.error} />
  const sim = examples.data?.find((e) => e.simType === slug)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 overflow-hidden rounded-2xl bg-tint-blue p-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6 md:px-8">
        <h1 className={`${h1} min-w-0`}>{topic.data.topic.title}</h1>
        {topics.some(([s]) => s === slug) && (
          <img src={`/img/materi/${slug}.svg`} alt="" width="320" height="140" className="h-auto w-full max-w-56 self-end sm:max-w-64 sm:shrink-0 sm:self-center" />
        )}
      </header>
      <TopicNav base="materi" current={slug} />

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section aria-labelledby="tujuan" className="rounded-xl border bg-muted/40 p-4">
            <h2 id="tujuan" className="type-h3 flex items-center gap-2 text-primary">
              <Target className="size-4" aria-hidden="true" /> Tujuan pembelajaran
            </h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line">{topic.data.topic.objectives}</p>
          </section>
          {list.length > 1 && (
            <nav aria-label="Daftar materi" className="space-y-2">
              {list.map((m) => (
                <Link key={m.id} to={`?m=${m.id}`} aria-current={m.id === id ? 'page' : undefined} className="hover-lift flex min-h-11 items-center rounded-lg border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/80 aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-primary">
                  {m.title}
                </Link>
              ))}
            </nav>
          )}
          {sections.length > 0 && (
            <nav aria-label="Bagian materi" className="hidden lg:block">
              <h2 className="type-h3 mb-2">Bagian</h2>
              <ol className="space-y-1.5">
                {sections.map((s, n) => (
                  <li key={n}>
                    <button type="button" onClick={() => go(n)} aria-current={n === i ? 'step' : undefined} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/80 aria-[current=step]:bg-accent aria-[current=step]:font-semibold aria-[current=step]:text-primary">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-input bg-background font-mono text-sm tabular-nums">{n + 1}</span>
                      {s.heading}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </aside>

        <div className="min-w-0 space-y-6">
          {!list.length ? (
            <EmptyState icon={BookOpen} title="Belum ada materi untuk topik ini" action={{ label: 'Kembali ke beranda', to: '/' }} />
          ) : !material.data || !ready ? (
            <Status error={material.error} />
          ) : section ? (
            <>
              <Card>
                <CardContent className="space-y-6">
                  <div>
                    <p className="text-sm text-muted-foreground tabular-nums">Bagian {i + 1} dari {sections.length}</p>
                    <h2 ref={heading} tabIndex={-1} className="mt-1 text-primary outline-none">{section.heading}</h2>
                    <p className="mt-3 max-w-xl leading-relaxed whitespace-pre-line">{section.body}</p>
                  </div>
                  {i === 0 && <MotionDemo slug={slug} />}
                  {section.media?.map((m, n) => <Media key={`${i}-${n}`} {...m} />)}
                </CardContent>
              </Card>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-between">
                <Button type="button" variant="outline" disabled={i === 0} onClick={() => go(i - 1)}>
                  <ArrowLeft data-icon="inline-start" /> Sebelumnya
                </Button>
                <Button type="button" disabled={i === sections.length - 1} onClick={() => go(i + 1)}>
                  Berikutnya <ArrowRight data-icon="inline-end" />
                </Button>
              </div>
            </>
          ) : (
            <EmptyState icon={BookOpen} title="Materi ini belum memiliki isi" action={{ label: 'Kembali ke beranda', to: '/' }} />
          )}
          <div className="flex flex-col gap-2 border-t pt-6 sm:flex-row">
            <Button asChild variant="outline">
              <Link to={sim ? simUrl(sim.simType, sim.simParams) : `/simulasi/${slug}`}><MonitorPlay data-icon="inline-start" /> Coba Simulasi</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={`/contoh/${slug}`}><Lightbulb data-icon="inline-start" /> Lihat contoh soal</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
