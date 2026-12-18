import { useState } from 'react'
import { ArrowLeft, Eye, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { api, apiUrl, ApiError, mediaUrl } from '@/api.js'
import { Field, FieldError } from '@/auth/AuthShell.jsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Status } from '@/content/shared.jsx'
import { Choice, ErrorAlert, TextArea, leaveOk, row, useAction, useDirty, useList, useTopics } from './ui.jsx'

// api() hanya mengirim JSON, jadi multipart memakai fetch sendiri.
export async function uploadFile(file) {
  const body = new FormData()
  body.append('file', file)
  const res = await fetch(apiUrl('/teacher/uploads'), { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, body })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error || 'Gagal mengunggah berkas.')
  return data
}

const kind = { image: 'Gambar', audio: 'Audio', video: 'Video' }

function FilePick({ label, accept, disabled, onFile }) {
  return (
    <Button asChild variant="outline" className="focus-within:ring-3 focus-within:ring-ring/80">
      <label>
        <Upload data-icon="inline-start" /> {label}
        <input type="file" className="sr-only" accept={accept} disabled={disabled}
          onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f) }} />
      </label>
    </Button>
  )
}

// Meniru tampilan bagian di pages/Materi.jsx (komponen Media di sana tidak diekspor).
function Preview({ material, onClose }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{material.title || 'Tanpa judul'}</DialogTitle>
          <DialogDescription>Pratinjau materi seperti yang dilihat siswa.</DialogDescription>
        </DialogHeader>
        {material.sections.map((s, i) => (
          <section key={i} className="min-w-0 space-y-3 border-t pt-4">
            <h3 className="text-primary">{s.heading}</h3>
            <p className="max-w-xl leading-relaxed whitespace-pre-line">{s.body}</p>
            {s.media.map((m, j) => {
              const src = mediaUrl(m.url)
              const cap = mediaUrl(m.captions_url)
              return (
              <figure key={j} className="space-y-2">
                {m.type === 'image' && <img src={src} alt={m.alt} className="h-auto w-full rounded-xl border" />}
                {m.type === 'audio' && <audio controls preload="metadata" src={src} aria-label={m.alt} className="w-full" />}
                {m.type === 'video' && (
                  <video controls playsInline preload="metadata" src={src} crossOrigin={cap && /^https?:\/\//.test(cap) ? 'anonymous' : undefined} aria-label={m.alt} className="aspect-video w-full rounded-xl border bg-muted">
                    {cap && <track kind="captions" src={cap} srcLang="id" label="Bahasa Indonesia" default />}
                  </video>
                )}
                {m.alt && <figcaption className="text-sm text-muted-foreground">{m.alt}</figcaption>}
              </figure>
              )
            })}
          </section>
        ))}
      </DialogContent>
    </Dialog>
  )
}

let uid = 0
const keyed = (x) => ({ ...x, key: ++uid })

function Form({ initial, done }) {
  const topics = useTopics()
  const [title, setTitle] = useState(initial.title)
  const [topicId, setTopicId] = useState(initial.topicId ? String(initial.topicId) : '')
  const [sections, setSections] = useState(() => initial.sections.map(keyed))
  const [preview, setPreview] = useState(false)
  const dirty = useDirty({ title, topicId, sections })
  const { error, busy, run, fields } = useAction()
  const patch = (key, f) => setSections((all) => all.map((s) => (s.key === key ? f(s) : s)))
  const patchMedia = (key, url, v) => patch(key, (s) => ({ ...s, media: s.media.map((m) => (m.url === url ? { ...m, ...v } : m)) }))

  const save = (e) => {
    e.preventDefault()
    run(async () => {
      await api(initial.id ? `/teacher/materials/${initial.id}` : '/teacher/materials', {
        method: initial.id ? 'PUT' : 'POST',
        body: { title, topicId: Number(topicId), sections },
      })
      done()
    })
  }

  return (
    <form onSubmit={save} data-dirty={dirty || undefined} noValidate className="space-y-6">
      <Button type="button" variant="ghost" onClick={() => (!dirty || leaveOk()) && done()}><ArrowLeft data-icon="inline-start" /> Kembali ke daftar</Button>
      <h2 className="text-primary">{initial.id ? 'Edit materi' : 'Materi baru'}</h2>
      {initial.status === 'published' && <p className="text-sm text-muted-foreground">Materi ini sudah terbit: perubahan langsung terlihat oleh siswa setelah disimpan.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="title" label="Judul" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} error={fields.title} hint="3–160 karakter." />
        <Choice id="topicId" label="Topik" value={topicId} onChange={setTopicId} options={topics} error={fields.topicId} />
      </div>
      {typeof fields.sections === 'string' && <FieldError>{fields.sections}</FieldError>}
      {sections.map((s, i) => (
        <fieldset key={s.key} className="min-w-0 space-y-4 rounded-xl border p-4">
          <legend className="px-1 text-sm font-semibold text-primary">Bagian {i + 1}</legend>
          {typeof fields.sections === 'object' && <FieldError>{fields.sections[i]}</FieldError>}
          <Field name={`heading-${s.key}`} label="Judul bagian" value={s.heading} maxLength={200} onChange={(e) => patch(s.key, (x) => ({ ...x, heading: e.target.value }))} />
          <TextArea id={`body-${s.key}`} label="Isi" rows={6} value={s.body} onChange={(e) => patch(s.key, (x) => ({ ...x, body: e.target.value }))} />
          {s.media.map((m, j) => (
            <div key={m.url} className="space-y-3 rounded-lg bg-muted/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 text-sm"><span className="font-semibold">{kind[m.type]}</span> <span className="font-mono text-sm break-all text-muted-foreground">{m.url}</span></p>
                <Button type="button" variant="outline" size="icon" aria-label={`Hapus ${kind[m.type].toLowerCase()} ${j + 1} dari bagian ${i + 1}`}
                  onClick={() => patch(s.key, (x) => ({ ...x, media: x.media.filter((y) => y.url !== m.url) }))}><Trash2 /></Button>
              </div>
              {m.type === 'image' && <img src={mediaUrl(m.url)} alt="" className="max-h-40 w-auto rounded-lg border" />}
              <Field name={`alt-${s.key}-${j}`} required={m.type === 'image'} label={m.type === 'image' ? 'Teks alternatif (wajib)' : 'Keterangan (opsional)'} value={m.alt ?? ''}
                onChange={(e) => patchMedia(s.key, m.url, { alt: e.target.value })} hint={m.type === 'image' ? 'Jelaskan isi gambar untuk siswa yang memakai pembaca layar.' : undefined} />
              {m.type === 'video' && (
                <div className="flex flex-wrap items-center gap-2">
                  <FilePick label={m.captions_url ? 'Ganti takarir (.vtt)' : 'Unggah takarir (.vtt)'} accept=".vtt" disabled={busy}
                    onFile={(f) => run(async () => {
                      const { url, type } = await uploadFile(f)
                      if (type !== 'captions') throw new ApiError(400, 'Takarir harus berupa berkas .vtt.')
                      patchMedia(s.key, m.url, { captions_url: url })
                    })} />
                  {m.captions_url && <span className="font-mono text-sm break-all text-muted-foreground">{m.captions_url}</span>}
                </div>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <FilePick label="Unggah media" accept=".jpg,.jpeg,.png,.mp3,.mp4" disabled={busy}
              onFile={(f) => run(async () => {
                const { url, type } = await uploadFile(f)
                if (type === 'captions') throw new ApiError(400, 'Berkas .vtt diunggah lewat tombol takarir pada video.')
                patch(s.key, (x) => ({ ...x, media: [...x.media, { type, url, alt: '' }] }))
              })} />
            {sections.length > 1 && (
              <Button type="button" variant="outline" onClick={() => window.confirm(`Hapus bagian ${i + 1} beserta isi dan medianya?`) && setSections(sections.filter((x) => x.key !== s.key))}>Hapus bagian {i + 1}</Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">JPG, PNG, MP3, atau MP4. Maksimal 50 MB.</p>
        </fieldset>
      ))}
      <Button type="button" variant="outline" onClick={() => setSections([...sections, keyed({ heading: '', body: '', media: [] })])}><Plus data-icon="inline-start" /> Tambah bagian</Button>
      <ErrorAlert error={error} />
      <div className="flex flex-wrap gap-2 border-t pt-6">
        <Button type="submit" disabled={busy}>{initial.id ? 'Simpan perubahan' : 'Simpan draf'}</Button>
        <Button type="button" variant="outline" onClick={() => setPreview(true)}><Eye data-icon="inline-start" /> Pratinjau</Button>
      </div>
      {preview && <Preview material={{ title, sections }} onClose={() => setPreview(false)} />}
    </form>
  )
}

export default function MateriTab() {
  const [{ data, error: loadError }, reload] = useList('/teacher/materials')
  const [editing, setEditing] = useState(null)
  const [preview, setPreview] = useState(null)
  const { error, busy, run } = useAction()

  if (editing) return <Form initial={editing} done={() => { setEditing(null); reload() }} />
  if (!data) return <Status error={loadError} />
  const get = (m) => api(`/teacher/materials/${m.id}`)
  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing({ title: '', sections: [{ heading: '', body: '', media: [] }] })}><Plus data-icon="inline-start" /> Materi baru</Button>
      <ErrorAlert error={error} />
      {!data.length && <p className="text-sm text-muted-foreground">Belum ada materi.</p>}
      <ul className="space-y-3">
        {data.map((m) => {
          const published = m.status === 'published'
          return (
            <li key={m.id} className={row}>
              <div className="min-w-0 space-y-1">
                <p className="font-semibold break-words">{m.title}</p>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant={published ? 'default' : 'outline'}>{published ? 'Terbit' : 'Draf'}</Badge>
                  {m.topicSlug.toUpperCase()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} aria-label={`Edit ${m.title}`} onClick={() => run(async () => setEditing(await get(m)))}><Pencil data-icon="inline-start" /> Edit</Button>
                <Button variant="outline" disabled={busy} aria-label={`Pratinjau ${m.title}`} onClick={() => run(async () => setPreview(await get(m)))}><Eye data-icon="inline-start" /> Pratinjau</Button>
                <Button variant="outline" disabled={busy} aria-label={`${published ? 'Jadikan draf' : 'Terbitkan'} ${m.title}`}
                  onClick={() => run(async () => { await api(`/teacher/materials/${m.id}/${published ? 'unpublish' : 'publish'}`, { method: 'POST' }); reload() })}>
                  {published ? 'Jadikan draf' : 'Terbitkan'}
                </Button>
                <Button variant="outline" size="icon" disabled={busy} aria-label={`Hapus ${m.title}`}
                  onClick={() => window.confirm(`Hapus materi "${m.title}"? Progres siswa pada materi ini ikut terhapus.`) && run(async () => { await api(`/teacher/materials/${m.id}`, { method: 'DELETE' }); reload() })}><Trash2 /></Button>
              </div>
            </li>
          )
        })}
      </ul>
      {preview && <Preview material={preview} onClose={() => setPreview(null)} />}
    </div>
  )
}
