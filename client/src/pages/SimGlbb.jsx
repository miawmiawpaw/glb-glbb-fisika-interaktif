import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, OctagonMinus, Pause, Play, RotateCcw } from 'lucide-react'
import { glb, parseDecimal } from '@glb/physics'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Toggle } from '@/components/ui/toggle'
import MotionGraph from '@/sim/MotionGraph.jsx'
import NumberField from '@/sim/NumberField.jsx'
import StepsPanel from '@/sim/StepsPanel.jsx'
import Track from '@/sim/Track.jsx'
import { fixed } from '@/sim/format.js'
import { computeGlbb, samples } from '@/sim/glbbRun.js'
import { palette } from '@/sim/palette.js'
import usePlayback from '@/sim/usePlayback.js'

const focus = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/80'
const segment = (on) =>
  `flex min-h-11 items-center justify-center rounded-md px-2 text-center text-sm transition-colors ${focus} ${
    on ? 'bg-background font-bold text-primary shadow-sm' : 'font-medium text-muted-foreground hover:text-foreground'
  }`
const fields = [
  { name: 'x0', label: 'Posisi awal', symbol: 'x₀', unit: 'm', inputMode: 'text', hint: '−1000 sampai 1000' },
  { name: 'v0', label: 'Kecepatan awal', symbol: 'v₀', unit: 'm/s', inputMode: 'text', hint: '−100 sampai 100. Negatif = bergerak ke kiri' },
  { name: 'a', label: 'Percepatan', symbol: 'a', unit: 'm/s²', inputMode: 'text', hint: '−50 sampai 50' },
  { name: 't', label: 'Waktu', symbol: 't', unit: 's', hint: 'Lebih dari 0, maksimal 3600' },
]

export default function SimGlbb() {
  const [query] = useSearchParams()
  const [text, setText] = useState(() => {
    const init = (k, fallback) => (query.get(k) ?? fallback).replace('.', ',')
    return { x0: init('x0', '0'), v0: init('v0', '20'), a: init('a', '-5'), t: init('t', '6') }
  })
  const [brake, setBrake] = useState(() => ['1', 'true'].includes(query.get('brake')))
  const [freeFall, setFreeFall] = useState(false)
  const [compare, setCompare] = useState(false)
  const [result, setResult] = useState(() => computeGlbb(text, brake))
  const [runId, setRunId] = useState(0)
  const { run, errors = {} } = result
  const { tSim, playing, play, pause, reset, speedup } = usePlayback(run?.t ?? 0)

  useEffect(() => {
    if (runId) { reset(); play() }
  }, [runId, reset, play])

  const compute = (nextText, nextBrake) => {
    const next = computeGlbb(nextText, nextBrake)
    setResult(next)
    if (next.run) setRunId((n) => n + 1)
    else {
      reset()
      // Fokus ke kolom pertama yang salah.
      const first = fields.find((f) => next.errors[f.name])
      if (first) document.getElementById(`f-${first.name}`)?.focus()
    }
  }
  const start = (e) => { e.preventDefault(); compute(text, brake) }
  const dropPreset = () => {
    const next = { ...text, v0: '0', a: '9,8' }
    setText(next)
    setBrake(false)
    setFreeFall(true)
    compute(next, false)
  }
  const replay = () => { reset(); setRunId((n) => n + 1) }

  const x = useCallback((t) => run.stateAt(t).x, [run])
  const v = useCallback((t) => run.stateAt(t).v, [run])
  const view = useMemo(() => {
    if (!run) return null
    const pts = samples(run)
    const at = (y) => (run.tStop === null ? [] : [{ t: run.tStop, y, label: palette.stop.label }])
    const ghostX = (t) => run.x0 + run.v0 * t
    return {
      x: [
        { label: 'GLBB', ...palette.glbb, points: pts.x },
        ...(compare ? [{ label: 'GLB', ...palette.glb, points: [[0, run.x0], [run.t, ghostX(run.t)]] }] : []),
      ],
      v: [
        { label: 'GLBB', ...palette.glbb, points: pts.v },
        ...(compare ? [{ label: 'GLB', ...palette.glb, points: [[0, run.v0], [run.t, run.v0]] }] : []),
      ],
      xMarks: at(run.xStop),
      vMarks: at(0),
      marker: run.tStop === null ? null : { x: run.xStop },
      ghost: compare ? { x: ghostX } : null,
      ref: glb({ x0: run.x0, v: run.v0, t: run.t }),
    }
  }, [run, compare])

  const rows = run && [
    ['Waktu (t)', `${fixed(run.t)} s`, `${fixed(run.t)} s`],
    ['Posisi awal (x₀)', `${fixed(run.x0)} m`, `${fixed(run.x0)} m`],
    ['Percepatan (a)', `${fixed(run.a)} m/s²`, `${fixed(0)} m/s²`],
    ['Kecepatan akhir (v)', `${fixed(run.v)} m/s`, `${fixed(run.v0)} m/s`],
    ['Posisi akhir (x)', `${fixed(run.x)} m`, `${fixed(view.ref.x)} m`],
    ['Perpindahan (s)', `${fixed(run.s)} m`, `${fixed(view.ref.s)} m`],
    ['Jarak tempuh', `${fixed(run.distance)} m`, `${fixed(view.ref.distance)} m`],
    ['Kecepatan rata-rata', `${fixed(run.vAvg)} m/s`, `${fixed(run.v0)} m/s`],
  ]

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Simulasi · GLBB</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-primary md:text-3xl">Gerak lurus berubah beraturan</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Petunjuk: isi nilai (boleh pakai koma, mis. 2,5), lalu tekan Jalankan atau Enter. Pada GLBB percepatan tetap, sehingga grafik x–t melengkung dan grafik v–t berupa garis lurus miring.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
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
                    <Link to="/simulasi/glb" className={segment(false)}>GLB</Link>
                    <Link to="/simulasi/glbb" aria-current="page" className={segment(true)}>GLBB</Link>
                    <Link to="/simulasi/parabola" className={segment(false)}>Parabola</Link>
                  </div>
                </nav>

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Tampilan</legend>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                    {[[false, 'Simulasi GLBB'], [true, 'Bandingkan GLB vs GLBB']].map(([k, label]) => (
                      <button key={label} type="button" aria-pressed={compare === k} onClick={() => setCompare(k)} className={segment(compare === k)}>{label}</button>
                    ))}
                  </div>
                  {compare && <p className="mt-2 text-xs text-muted-foreground">Kedua benda memakai x₀, v₀, dan t yang sama. Benda GLB memakai a = 0.</p>}
                </fieldset>

                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={dropPreset}><ArrowDown data-icon="inline-start" /> Jatuh bebas</Button>
                    <Toggle variant="outline" pressed={brake} onPressedChange={setBrake} className="border-input aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-primary">
                      <OctagonMinus aria-hidden="true" /> Mode pengereman{brake ? ': aktif' : ''}
                    </Toggle>
                  </div>
                  {freeFall && <p role="status" className="text-xs text-muted-foreground">Jatuh bebas: v₀ = 0, a = 9,8 m/s² (arah bawah positif).</p>}
                  {brake && <p className="text-xs text-muted-foreground">Benda tetap diam setelah kecepatannya mencapai 0, tidak berbalik arah. Tekan Jalankan untuk menerapkan.</p>}
                </div>

                <div className="space-y-4">
                  {fields.map((f) => (
                    <NumberField
                      key={f.name}
                      {...f}
                      value={parseDecimal(text[f.name])}
                      initialText={text[f.name]}
                      error={errors[f.name]}
                      onChange={(_, raw) => {
                        setText((prev) => ({ ...prev, [f.name]: raw }))
                        if (f.name === 'v0' || f.name === 'a') setFreeFall(false)
                      }}
                    />
                  ))}
                </div>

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
              <Track t={Math.min(tSim, run.t)} tEnd={run.t} x={x} v={v} speedup={speedup} range={run.range} marker={view.marker} ghost={view.ghost} />
              {run.tStop !== null && (
                <p className="rounded-lg border bg-secondary px-3 py-2 text-sm">
                  <span className="font-semibold text-primary">{`${run.brake ? 'Berhenti' : 'Berhenti sesaat'} t = ${fixed(run.tStop)} s, x = ${fixed(run.xStop)} m`}</span>
                  {' '}(penanda v = 0 di animasi dan grafik). {run.brake ? 'Setelah itu benda tetap diam.' : 'Setelah itu benda berbalik arah.'}
                </p>
              )}
              <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                  <CardTitle className="font-bold"><h2>Grafik</h2></CardTitle>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><svg width="24" height="6" aria-hidden="true"><line x1="0" x2="24" y1="3" y2="3" stroke={palette.glbb.color} strokeWidth="2.5" /></svg>GLBB (garis penuh)</span>
                    {compare && <span className="flex items-center gap-1.5"><svg width="24" height="6" aria-hidden="true"><line x1="0" x2="24" y1="3" y2="3" stroke={palette.glb.color} strokeWidth="2.5" strokeDasharray="5 3" /></svg>GLB (putus-putus)</span>}
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-orange" aria-hidden="true" />posisi sekarang</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <MotionGraph series={view.x} markers={view.xMarks} xLabel="t (s)" yLabel="x (m)" cursorT={tSim} height={220} />
                  <MotionGraph series={view.v} markers={view.vMarks} xLabel="t (s)" yLabel="v (m/s)" cursorT={tSim} height={190} />
                </CardContent>
              </Card>
              <div className="grid gap-6 xl:grid-cols-2">
                <Card className="min-w-0 self-start">
                  <CardHeader>
                    <CardTitle className="font-bold"><h2>Tabel hasil</h2></CardTitle>
                    <CardDescription>Keadaan akhir gerak</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      {compare && (
                        <TableHeader>
                          <TableRow>
                            <TableHead scope="col">Besaran</TableHead>
                            <TableHead scope="col" className="text-right">GLBB</TableHead>
                            <TableHead scope="col" className="text-right">GLB</TableHead>
                          </TableRow>
                        </TableHeader>
                      )}
                      <TableBody>
                        {rows.map(([k, value, ref]) => (
                          <TableRow key={k}>
                            <TableHead scope="row" className="h-auto py-2 whitespace-normal">{k}</TableHead>
                            <TableCell className="text-right font-mono tabular-nums">{value}</TableCell>
                            {compare && <TableCell className="text-right font-mono tabular-nums">{ref}</TableCell>}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <StepsPanel steps={run.steps} description={compare ? 'Perhitungan untuk benda GLBB' : undefined} />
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
