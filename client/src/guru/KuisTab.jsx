import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, ApiError } from '@/api.js'
import { Field, FieldError } from '@/auth/AuthShell.jsx'
import { Button } from '@/components/ui/button'
import { Status } from '@/content/shared.jsx'
import { Choice, ErrorAlert, box, check, leaveOk, row, useAction, useDirty, useList, useTopics } from './ui.jsx'

function Form({ initial, classes, done }) {
  const topics = useTopics()
  const [{ data: questions, error: loadError }] = useList('/teacher/questions')
  const [v, setV] = useState(() => ({
    title: initial.title ?? '',
    topicId: initial.topicId ? String(initial.topicId) : '',
    minutes: ((initial.timeLimitSec ?? 600) / 60).toLocaleString('id-ID', { useGrouping: false }),
    maxAttempts: String(initial.maxAttempts ?? 3),
    passScore: String(initial.passScore ?? 75),
    shuffle: initial.shuffle ?? false,
    classId: initial.classId ? String(initial.classId) : 'none',
    questionIds: initial.questionIds ?? [],
  }))
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x?.target ? x.target.value : x }))
  const { error, busy, run, fields } = useAction()
  const dirty = useDirty(v)

  const save = (e) => {
    e.preventDefault()
    const foreign = initial.classId && !classes.some((c) => c.id === initial.classId)
    if (foreign && v.classId === 'none' && !window.confirm('Kuis ini milik kelas guru lain. Jika disimpan sebagai "Semua siswa", kuis akan terlihat oleh semua siswa. Lanjutkan?')) return
    run(async () => {
      // Kosong akan diam-diam diganti default oleh server (3 / 75).
      const empty = {}
      if (!v.maxAttempts.trim()) empty.maxAttempts = 'Kesempatan wajib diisi (1-10).'
      if (!v.passScore.trim()) empty.passScore = 'Ketuntasan wajib diisi (0-100).'
      if (Object.keys(empty).length) throw new ApiError(400, 'Data tidak valid. Periksa kolom yang ditandai.', empty)
      const { minutes, ...rest } = v
      // NaN menjadi null di JSON -> server menolak dengan pesan batas waktu.
      await api(initial.id ? `/teacher/quizzes/${initial.id}` : '/teacher/quizzes', {
        method: initial.id ? 'PUT' : 'POST',
        body: { ...rest, topicId: Number(v.topicId), timeLimitSec: Math.round(Number(minutes.replace(',', '.')) * 60), classId: v.classId === 'none' ? null : Number(v.classId) },
      })
      done()
    })
  }
  // Soal guru lain yang terlanjur ada di kuis ini tidak ikut di daftar; tetap tampilkan supaya bisa dilepas.
  const hidden = v.questionIds.filter((id) => !questions?.some((q) => q.id === id))
  const toggle = (id) => set('questionIds')(v.questionIds.includes(id) ? v.questionIds.filter((x) => x !== id) : [...v.questionIds, id])

  return (
    <form onSubmit={save} data-dirty={dirty || undefined} noValidate className="max-w-xl space-y-6">
      <Button type="button" variant="ghost" onClick={() => (!dirty || leaveOk()) && done()}><ArrowLeft data-icon="inline-start" /> Kembali ke daftar</Button>
      <h2 className="text-xl font-bold text-primary">{initial.id ? 'Edit kuis' : 'Kuis baru'}</h2>
      <Field name="title" label="Judul kuis" value={v.title} onChange={set('title')} maxLength={160} error={fields.title} hint="3–160 karakter." />
      <Choice id="topicId" label="Topik" value={v.topicId} onChange={set('topicId')} options={topics} error={fields.topicId} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="minutes" label="Waktu (menit)" inputMode="decimal" value={v.minutes} onChange={set('minutes')} error={fields.timeLimitSec} hint="1–120." />
        <Field name="maxAttempts" label="Kesempatan" inputMode="numeric" value={v.maxAttempts} onChange={set('maxAttempts')} error={fields.maxAttempts} hint="1–10." />
        <Field name="passScore" label="Ketuntasan" inputMode="numeric" value={v.passScore} onChange={set('passScore')} error={fields.passScore} hint="Nilai 0–100." />
      </div>
      <label className={check}>
        <input type="checkbox" className={box} checked={v.shuffle} onChange={(e) => set('shuffle')(e.target.checked)} />
        Acak urutan soal
      </label>
      <Choice id="classId" label="Untuk kelas (opsional)" value={v.classId} onChange={set('classId')} error={fields.classId}
        hint="Kuis kelas hanya terlihat oleh anggota kelas itu."
        options={[['none', 'Semua siswa'], ...classes.map((c) => [String(c.id), c.name]),
          ...(v.classId !== 'none' && !classes.some((c) => String(c.id) === v.classId) ? [[v.classId, `Kelas #${v.classId}`]] : [])]} />
      <fieldset aria-describedby="soal-error" className="min-w-0 space-y-1.5">
        <legend className="text-sm font-semibold">Soal (<span className="font-mono tabular-nums">{v.questionIds.length}</span> dipilih)</legend>
        {!questions ? <Status error={loadError} /> : !questions.length && !hidden.length ? (
          <p className="text-sm text-muted-foreground">Belum ada soal. Buat dulu di tab Bank soal.</p>
        ) : (
          <div className="max-h-80 divide-y overflow-y-auto rounded-lg border px-3">
            {[...hidden.map((id) => ({ id, prompt: `Soal #${id} bukan buatanmu. Kalau dilepas, tidak bisa dipilih lagi.` })), ...questions].map((q) => (
              <label key={q.id} className={`${check} py-2`}>
                <input type="checkbox" className={box} checked={v.questionIds.includes(q.id)} onChange={() => toggle(q.id)} />
                <span className="min-w-0 break-words"><span className="font-mono text-xs text-muted-foreground">{q.topicSlug?.toUpperCase()}</span> {q.prompt}</span>
              </label>
            ))}
          </div>
        )}
        <FieldError id="soal-error">{fields.questionIds}</FieldError>
      </fieldset>
      <ErrorAlert error={error} />
      <Button type="submit" disabled={busy}>{initial.id ? 'Simpan perubahan' : 'Simpan kuis'}</Button>
    </form>
  )
}

export default function KuisTab() {
  const [{ data, error: loadError }, reload] = useList('/teacher/quizzes')
  const [{ data: classes, error: classError }] = useList('/classes')
  const [editing, setEditing] = useState(null)
  const { error, busy, run } = useAction()

  if (!data || !classes) return <Status error={loadError || classError} />
  if (editing) return <Form initial={editing} classes={classes} done={() => { setEditing(null); reload() }} />
  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing({})}><Plus data-icon="inline-start" /> Kuis baru</Button>
      <ErrorAlert error={error} />
      {!data.length && <p className="text-sm text-muted-foreground">Belum ada kuis.</p>}
      <ul className="space-y-3">
        {data.map((q) => (
          <li key={q.id} className={row}>
            <div className="min-w-0 space-y-1">
              <p className="font-semibold break-words">{q.title}</p>
              <p className="text-xs text-muted-foreground">
                {q.topicSlug.toUpperCase()} · {q.questionIds.length} soal · {(q.timeLimitSec / 60).toLocaleString('id-ID')} menit · {q.maxAttempts} kesempatan · tuntas {q.passScore}
                {' · '}{q.classId ? classes.find((c) => c.id === q.classId)?.name ?? `Kelas #${q.classId}` : 'Semua siswa'}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" disabled={busy} aria-label={`Edit ${q.title}`} onClick={() => setEditing(q)}><Pencil data-icon="inline-start" /> Edit</Button>
              <Button variant="outline" size="icon" disabled={busy} aria-label={`Hapus ${q.title}`}
                onClick={() => window.confirm(`Hapus kuis "${q.title}"?`) && run(async () => { await api(`/teacher/quizzes/${q.id}`, { method: 'DELETE' }); reload() })}><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
