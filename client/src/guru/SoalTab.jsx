import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '@/api.js'
import { Field, FieldError } from '@/auth/AuthShell.jsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Status, topics as slugs } from '@/content/shared.jsx'
import { Choice, ErrorAlert, TextArea, box, leaveOk, row, useAction, useDirty, useList, useTopics } from './ui.jsx'

const types = [['mc', 'Pilihan ganda'], ['numeric', 'Isian angka']]
const comma = (s) => String(s).replace('.', ',')

function Form({ initial, done }) {
  const topics = useTopics()
  const [v, setV] = useState(() => ({
    topicId: initial.topicId ? String(initial.topicId) : '',
    type: initial.type ?? 'mc',
    prompt: initial.prompt ?? '',
    options: initial.options ?? [{ id: 'a', text: '' }, { id: 'b', text: '' }],
    answerKey: initial.type === 'numeric' ? comma(initial.answerKey) : initial.answerKey ?? '',
    tolerancePct: comma(initial.tolerancePct ?? 1),
    explanation: initial.explanation ?? '',
  }))
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x?.target ? x.target.value : x }))
  const { error, busy, run, fields } = useAction()
  const mc = v.type === 'mc'
  const dirty = useDirty(v)

  const save = (e) => {
    e.preventDefault()
    run(async () => {
      await api(initial.id ? `/teacher/questions/${initial.id}` : '/teacher/questions', {
        method: initial.id ? 'PUT' : 'POST',
        body: { ...v, topicId: Number(v.topicId), options: mc ? v.options : null, tolerancePct: mc ? 1 : v.tolerancePct.replace(',', '.') },
      })
      done()
    })
  }
  const nextId = () => [...'abcdef'].find((c) => !v.options.some((o) => o.id === c))

  return (
    <form onSubmit={save} data-dirty={dirty || undefined} noValidate className="max-w-xl space-y-6">
      <Button type="button" variant="ghost" onClick={() => (!dirty || leaveOk()) && done()}><ArrowLeft data-icon="inline-start" /> Kembali ke daftar</Button>
      <h2 className="text-xl font-bold text-primary">{initial.id ? 'Edit soal' : 'Soal baru'}</h2>
      {initial.usedInAttempts && <p className="text-sm text-muted-foreground">Soal ini sudah pernah dikerjakan siswa. Menyimpan akan membuat versi baru; riwayat dan nilai lama tidak berubah.</p>}
      <Choice id="topicId" label="Topik" value={v.topicId} onChange={set('topicId')} options={topics} error={fields.topicId} />
      <Choice id="type" label="Jenis soal" value={v.type} onChange={(t) => setV({ ...v, type: t, answerKey: '' })} options={types} error={fields.type} />
      <TextArea id="prompt" label="Teks soal" value={v.prompt} onChange={set('prompt')} error={fields.prompt} />
      {mc ? (
        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-semibold">Pilihan jawaban (tandai yang benar)</legend>
          {v.options.map((o, i) => (
            <div key={o.id} className="flex items-center gap-2">
              <label className="flex size-11 shrink-0 items-center justify-center">
                <input type="radio" name="kunci" className={box} checked={v.answerKey === o.id} onChange={() => set('answerKey')(o.id)} aria-label={`Pilihan ${i + 1} adalah jawaban benar`} />
              </label>
              <Input aria-label={`Teks pilihan ${i + 1}`} value={o.text} onChange={(e) => set('options')(v.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)))} />
              {v.options.length > 2 && (
                <Button type="button" variant="outline" size="icon" aria-label={`Hapus pilihan ${i + 1}`}
                  onClick={() => setV({ ...v, options: v.options.filter((x) => x.id !== o.id), answerKey: v.answerKey === o.id ? '' : v.answerKey })}><Trash2 /></Button>
              )}
            </div>
          ))}
          <FieldError>{fields.options}</FieldError>
          <FieldError>{fields.answerKey}</FieldError>
          {v.options.length < 6 && (
            <Button type="button" variant="outline" onClick={() => set('options')([...v.options, { id: nextId(), text: '' }])}><Plus data-icon="inline-start" /> Tambah pilihan</Button>
          )}
        </fieldset>
      ) : (
        <>
          {/* inputMode text: kunci boleh negatif */}
          <Field name="answerKey" label="Kunci jawaban" inputMode="text" value={v.answerKey} onChange={set('answerKey')} error={fields.answerKey} hint="Angka, boleh memakai koma. Contoh: 2,5 atau -9,8." />
          <Field name="tolerancePct" label="Toleransi (%)" inputMode="decimal" value={v.tolerancePct} onChange={set('tolerancePct')} error={fields.tolerancePct} hint="0–50 persen dari kunci. Bawaan 1." />
        </>
      )}
      <TextArea id="explanation" label="Pembahasan" value={v.explanation} onChange={set('explanation')} error={fields.explanation} />
      <ErrorAlert error={error} />
      <Button type="submit" disabled={busy}>{initial.id ? 'Simpan perubahan' : 'Simpan soal'}</Button>
    </form>
  )
}

export default function SoalTab() {
  const [topic, setTopic] = useState('all')
  const [{ data, error: loadError }, reload] = useList(`/teacher/questions${topic === 'all' ? '' : `?topic=${topic}`}`)
  const [editing, setEditing] = useState(null)
  const { error, busy, run } = useAction()

  if (editing) return <Form initial={editing} done={() => { setEditing(null); reload() }} />
  if (!data) return <Status error={loadError} />
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="sm:w-56">
          <Choice id="filter-topik" label="Filter topik" value={topic} onChange={setTopic} options={[['all', 'Semua topik'], ...slugs]} />
        </div>
        <Button onClick={() => setEditing({})}><Plus data-icon="inline-start" /> Soal baru</Button>
      </div>
      <ErrorAlert error={error} />
      {!data.length && <p className="text-sm text-muted-foreground">Belum ada soal.</p>}
      <ul className="space-y-3">
        {data.map((q) => (
          <li key={q.id} className={row}>
            <div className="min-w-0 space-y-1">
              <p className="line-clamp-3 break-words">{q.prompt}</p>
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline">{q.type === 'mc' ? 'Pilihan ganda' : 'Isian angka'}</Badge>
                {q.topicSlug.toUpperCase()}
                {q.usedInAttempts && <span>· sudah dikerjakan</span>}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" disabled={busy} aria-label={`Edit soal: ${q.prompt}`} onClick={() => setEditing(q)}><Pencil data-icon="inline-start" /> Edit</Button>
              <Button variant="outline" size="icon" disabled={busy} aria-label={`Hapus soal: ${q.prompt}`}
                onClick={() => window.confirm('Hapus soal ini? Soal juga dikeluarkan dari semua kuis. Riwayat siswa tidak berubah.') && run(async () => { await api(`/teacher/questions/${q.id}`, { method: 'DELETE' }); reload() })}><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
