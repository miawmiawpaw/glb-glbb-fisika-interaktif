import { useState } from 'react'
import { ArrowLeft, Download, Plus, Trash2 } from 'lucide-react'
import { api, ApiError } from '@/api.js'
import { Field } from '@/auth/AuthShell.jsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Status } from '@/content/shared.jsx'
import { ErrorAlert, row, useAction, useList } from './ui.jsx'

// Unduhan butuh header Bearer, jadi tidak bisa <a href> biasa.
export async function downloadRecap(id, code) {
  const res = await fetch(`/api/classes/${id}/recap.xlsx`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).error || 'Gagal mengunduh rekap.')
  const url = URL.createObjectURL(await res.blob())
  Object.assign(document.createElement('a'), { href: url, download: `rekap-${code}.xlsx` }).click()
  setTimeout(() => URL.revokeObjectURL(url))
}

const num = (n) => (n == null ? '–' : n.toLocaleString('id-ID', { maximumFractionDigits: 1 }))
const cell = 'text-right font-mono tabular-nums'

function Recap({ cls, back }) {
  const [{ data, error: loadError }] = useList(`/classes/${cls.id}/recap`)
  const { error, busy, run } = useAction()
  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={back}><ArrowLeft data-icon="inline-start" /> Kembali ke daftar</Button>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold text-primary">Rekap {cls.name}</h2>
        <Button disabled={!data || busy} onClick={() => run(() => downloadRecap(cls.id, cls.code))}><Download data-icon="inline-start" /> Unduh Excel</Button>
      </div>
      <ErrorAlert error={error} />
      {!data ? <Status error={loadError} /> : (
        <>
          <section className="space-y-3">
            <h3 className="font-semibold">Nilai tertinggi per siswa</h3>
            {!data.students.length ? <p className="text-sm text-muted-foreground">Belum ada siswa yang bergabung. Bagikan kode <span className="font-mono">{cls.code}</span>.</p> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Siswa</TableHead>
                    {data.quizzes.map((q) => <TableHead key={q.id} className="text-right">{q.title}</TableHead>)}
                    <TableHead className="text-right">Materi selesai</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.students.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell><span className="block font-medium">{s.name}</span><span className="text-xs text-muted-foreground">{s.email}</span></TableCell>
                      {data.quizzes.map((q) => <TableCell key={q.id} className={cell}>{num(s.scores[q.id])}</TableCell>)}
                      <TableCell className={cell}>{s.materialsCompleted}/{s.materialsTotal}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
          <section className="space-y-3">
            <h3 className="font-semibold">Ringkasan per kuis</h3>
            {!data.quizzes.length ? <p className="text-sm text-muted-foreground">Belum ada kuis untuk kelas ini.</p> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kuis</TableHead>
                    <TableHead className="text-right">Rata-rata</TableHead>
                    <TableHead className="text-right">Tertinggi</TableHead>
                    <TableHead className="text-right">Terendah</TableHead>
                    <TableHead className="text-right">% tuntas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.quizzes.map((q) => {
                    const s = data.summary[q.id]
                    return (
                      <TableRow key={q.id}>
                        <TableCell className="font-medium">{q.title}</TableCell>
                        <TableCell className={cell}>{num(s.avg)}</TableCell>
                        <TableCell className={cell}>{num(s.max)}</TableCell>
                        <TableCell className={cell}>{num(s.min)}</TableCell>
                        <TableCell className={cell}>{num(s.passPct)}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </section>
          <section className="space-y-3">
            <h3 className="font-semibold">Soal paling sering salah</h3>
            {!data.quizzes.some((q) => data.mostMissed[q.id].length) ? <p className="text-sm text-muted-foreground">Belum ada jawaban salah.</p> :
              data.quizzes.filter((q) => data.mostMissed[q.id].length).map((q) => (
                <div key={q.id} className="space-y-1.5">
                  <h4 className="text-sm font-medium text-primary">{q.title}</h4>
                  <ol className="list-decimal space-y-1 pl-5 text-sm">
                    {data.mostMissed[q.id].map((m) => (
                      <li key={m.questionId}>{m.prompt} <span className="text-muted-foreground">(salah <span className="font-mono tabular-nums">{m.wrongCount}</span> dari <span className="font-mono tabular-nums">{m.attemptCount}</span>)</span></li>
                    ))}
                  </ol>
                </div>
              ))}
          </section>
        </>
      )}
    </div>
  )
}

export default function KelasTab() {
  const [{ data, error: loadError }, reload] = useList('/classes')
  const [name, setName] = useState('')
  const [recap, setRecap] = useState(null)
  const { error, busy, run, fields } = useAction()

  if (recap) return <Recap cls={recap} back={() => setRecap(null)} />
  if (!data) return <Status error={loadError} />
  const create = (e) => {
    e.preventDefault()
    run(async () => {
      await api('/classes', { method: 'POST', body: { name } })
      setName('')
      reload()
    })
  }
  return (
    <div className="space-y-6">
      <form onSubmit={create} noValidate className="max-w-xl space-y-3">
        <Field name="name" label="Nama kelas baru" placeholder="XI IPA 2" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} error={fields.name} />
        <Button type="submit" disabled={busy}><Plus data-icon="inline-start" /> Buat kelas</Button>
      </form>
      {!fields.name && <ErrorAlert error={error} />}
      {!data.length && <p className="text-sm text-muted-foreground">Belum ada kelas.</p>}
      <ul className="space-y-3">
        {data.map((c) => (
          <li key={c.id} className={row}>
            <div className="min-w-0 space-y-1">
              <p className="font-semibold break-words">{c.name}</p>
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>Kode <span className="font-mono text-sm font-semibold tracking-widest text-foreground select-all">{c.code}</span></span>
                <Badge variant={c.isActive ? 'default' : 'outline'}>{c.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
                {c.memberCount} siswa
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" aria-label={`Lihat rekap ${c.name}`} onClick={() => setRecap(c)}>Lihat rekap</Button>
              <Button variant="outline" disabled={busy} aria-label={`${c.isActive ? 'Nonaktifkan' : 'Aktifkan'} kode ${c.name}`}
                onClick={() => run(async () => { await api(`/classes/${c.id}`, { method: 'PATCH', body: { isActive: !c.isActive } }); reload() })}>
                {c.isActive ? 'Nonaktifkan kode' : 'Aktifkan kode'}
              </Button>
              <Button variant="outline" size="icon" disabled={busy} aria-label={`Hapus ${c.name}`}
                onClick={() => window.confirm(`Hapus kelas "${c.name}"? Keanggotaan siswa ikut terhapus.`) && run(async () => { await api(`/classes/${c.id}`, { method: 'DELETE' }); reload() })}><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
