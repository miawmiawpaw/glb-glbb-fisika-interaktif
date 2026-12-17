import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { msToKmh, parseDecimal } from '@glb/physics'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table'
import MotionGraph from '@/sim/MotionGraph.jsx'
import NumberField from '@/sim/NumberField.jsx'
import StepsPanel from '@/sim/StepsPanel.jsx'
import Track from '@/sim/Track.jsx'
import { fixed } from '@/sim/format.js'
import { computeGlb } from '@/sim/glbRun.js'
import { palette } from '@/sim/palette.js'
import usePlayback from '@/sim/usePlayback.js'

const focus = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/80'
const segment = (on) =>
  `flex min-h-11 items-center justify-center rounded-md px-2 text-center text-sm transition-colors ${focus} ${
    on ? 'bg-background font-bold text-primary shadow-sm' : 'font-medium text-muted-foreground hover:text-foreground'
  }`
const fields = [
  { name: 'x0', label: 'Posisi awal', symbol: 'x₀', unit: 'm', inputMode: 'text', hint: '−1000 sampai 1000' },
  { name: 's', label: 'Perpindahan', symbol: 's', unit: 'm', inputMode: 'text', hint: 'Kosongkan bila ingin dihitung', solve: true },
  { name: 'v', label: 'Kecepatan', symbol: 'v', inputMode: 'text', hint: '−100 sampai 100 m/s. Negatif = bergerak ke kiri' },
  { name: 't', label: 'Waktu', symbol: 't', unit: 's', hint: 'Lebih dari 0, maksimal 3600' },
]

export default function SimGlb() {
  const [query] = useSearchParams()
  const [text, setText] = useState(() => {
    const init = (k, fallback) => (query.get(k) ?? fallback).replace('.', ',')
    return { x0: init('x0', '0'), s: '', v: init('v', '2'), t: init('t', '10') }
  })
  const [mode, setMode] = useState('posisi')
  const [unit, setUnit] = useState('m/s')
  const [result, setResult] = useState(() => computeGlb(text, 'posisi', 'm/s'))
  const [runId, setRunId] = useState(0)
  const { run, errors = {}, error } = result
  const { tSim, playing, play, pause, reset, speedup } = usePlayback(run?.t ?? 0)

  useEffect(() => {
    if (runId) { reset(); play() }
  }, [runId, reset, play])

  const start = (e) => {
    e.preventDefault()
    const next = computeGlb(text, mode, unit)
    setResult(next)
    if (next.run) setRunId((n) => n + 1)
    else {
      reset()
      // Fokus ke kolom pertama yang salah.
      const first = fields.find((f) => next.errors?.[f.name])
      if (first) document.getElementById(`f-${first.name}`)?.focus()
    }
  }
  const replay = () => { reset(); setRunId((n) => n + 1) }

  const x = useCallback((t) => run.x0 + run.v * t, [run])
  const v = useCallback(() => run.v, [run])
  const graphs = useMemo(() => run && {
    x: [{ label: 'GLB', ...palette.glb, points: [[0, run.x0], [run.t, run.x]] }],
    v: [{ label: 'GLB', ...palette.glb, points: [[0, run.v], [run.t, run.v]] }],
  }, [run])

  const unitSelect = (
    <Select value={unit} onValueChange={setUnit}>
      <SelectTrigger aria-label="Satuan kecepatan" className="ml-2 w-28 shrink-0 font-mono text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="m/s">m/s</SelectItem>
        <SelectItem value="km/jam">km/jam</SelectItem>
      </SelectContent>
    </Select>
  )

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Simulasi · GLB</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-primary md:text-3xl">Gerak lurus beraturan</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Petunjuk: isi nilai (boleh pakai koma, mis. 2,5), lalu tekan Jalankan atau Enter. Pada GLB kecepatan tetap, sehingga grafik x–t berupa garis lurus dan grafik v–t mendatar.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Card className="gap-0 py-0">
            <CardHeader className="border-b py-4">
              <CardTitle className="font-bold"><h2>Pengaturan</h2></CardTitle>
              <CardDescription>Ubah nilai, lalu tekan Jalankan.</CardDescription>
            </CardHeader>
            <CardContent className="py-5">
              <form noValidate onSubmit={start} className="space-y-6">
                <nav aria-label="Jenis gerak">
                  <p className="mb-2 text-sm font-semibold">Jenis gerak</p>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                    <Link to="/simulasi/glb" aria-current="page" className={segment(true)}>GLB</Link>
                    <Link to="/simulasi/glbb" className={segment(false)}>GLBB</Link>
                    <Link to="/simulasi/parabola" className={segment(false)}>Parabola</Link>
                  </div>
                </nav>

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Yang dihitung</legend>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                    {[['posisi', 'Hitung posisi'], ['cari', 'Hitung s / v / t']].map(([k, label]) => (
                      <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={segment(mode === k)}>{label}</button>
                    ))}
                  </div>
                  {mode === 'cari' && <p className="mt-2 text-xs text-muted-foreground">Isi dua dari s, v, t. Kosongkan satu yang ingin dicari.</p>}
                </fieldset>

                <div className="space-y-4">
                  {fields.filter((f) => !f.solve || mode === 'cari').map((f) => (
                    <NumberField
                      key={f.name}
                      {...f}
                      {...(f.name === 'v' && { unit: unitSelect, unitLabel: unit })}
                      value={parseDecimal(text[f.name])}
                      initialText={text[f.name]}
                      error={errors[f.name]}
                      onChange={(_, raw) => setText((prev) => ({ ...prev, [f.name]: raw }))}
                    />
                  ))}
                </div>

                {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

                <div className="grid grid-cols-2 gap-2">
                  <Button type="submit" className="col-span-2 h-11"><Play data-icon="inline-start" /> Jalankan</Button>
                  <Button type="button" variant="outline" className="h-11" disabled={!run || (!playing && (tSim === 0 || tSim >= run.t))} onClick={playing ? pause : play}>
                    {playing || tSim === 0 || tSim >= run?.t
                      ? <><Pause data-icon="inline-start" /> Jeda</>
                      : <><Play data-icon="inline-start" /> Lanjutkan</>}
                  </Button>
                  <Button type="button" variant="ghost" className="h-11" disabled={!run} onClick={replay}><RotateCcw data-icon="inline-start" /> Ulangi</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          {run ? (
            <>
              <Track t={Math.min(tSim, run.t)} tEnd={run.t} x={x} v={v} speedup={speedup} />
              <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                  <CardTitle className="font-bold"><h2>Grafik</h2></CardTitle>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><svg width="24" height="6" aria-hidden="true"><line x1="0" x2="24" y1="3" y2="3" stroke={palette.glb.color} strokeWidth="2.5" strokeDasharray="5 3" /></svg>GLB (putus-putus)</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-orange" aria-hidden="true" />posisi sekarang</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <MotionGraph series={graphs.x} xLabel="t (s)" yLabel="x (m)" cursorT={tSim} height={220} />
                  <MotionGraph series={graphs.v} xLabel="t (s)" yLabel="v (m/s)" cursorT={tSim} height={190} />
                </CardContent>
              </Card>
              <div className="grid gap-6 xl:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-bold"><h2>Tabel hasil</h2></CardTitle>
                    <CardDescription>Keadaan akhir gerak</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableBody>
                        {[
                          ['Waktu (t)', `${fixed(run.t)} s`],
                          ['Posisi awal (x₀)', `${fixed(run.x0)} m`],
                          ['Perpindahan (s)', `${fixed(run.s)} m`],
                          ['Jarak tempuh', `${fixed(Math.abs(run.s))} m`],
                          ['Posisi akhir (x)', `${fixed(run.x)} m`],
                          ['Kecepatan (v)', `${fixed(run.v)} m/s`],
                          ['Kecepatan (v)', `${fixed(msToKmh(run.v))} km/jam`],
                        ].map(([k, value], i) => (
                          <TableRow key={i}>
                            <TableHead scope="row" className="h-auto py-2 whitespace-normal">{k}</TableHead>
                            <TableCell className="text-right font-mono tabular-nums">{value}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <StepsPanel steps={run.steps} />
              </div>
            </>
          ) : (
            <div className="bg-grid-mm flex min-h-[220px] items-center justify-center rounded-xl border p-6 text-center text-sm text-muted-foreground">
              Perbaiki isian di Pengaturan, lalu tekan Jalankan untuk melihat animasi, grafik, dan hasil.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
