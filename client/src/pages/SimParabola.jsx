import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { parseDecimal } from '@glb/physics'
import CountUp from '@/components/CountUp.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table'
import NumberField from '@/sim/NumberField.jsx'
import RunControls from '@/sim/RunControls.jsx'
import StepsPanel from '@/sim/StepsPanel.jsx'
import Trajectory from '@/sim/Trajectory.jsx'
import { fixed } from '@/sim/format.js'
import { computeParabola } from '@/sim/parabolaRun.js'
import usePlayback from '@/sim/usePlayback.js'

const segment = (on) =>
  `flex min-h-11 items-center justify-center rounded-md px-2 text-center text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/80 ${
    on ? 'bg-background font-bold text-primary shadow-sm' : 'font-medium text-muted-foreground hover:text-foreground'
  }`
const fields = [
  { name: 'v0', label: 'Kecepatan awal', symbol: 'v₀', unit: 'm/s', hint: 'Lebih dari 0, maksimal 100', slider: [1, 100, 1] },
  { name: 'thetaDeg', label: 'Sudut', symbol: 'θ', unit: '°', hint: '0 sampai 90. Sudut 0 butuh ketinggian awal lebih dari 0', slider: [0, 90, 1] },
  { name: 'h0', label: 'Ketinggian awal', symbol: 'h₀', unit: 'm', hint: '0 sampai 1000', slider: [0, 100, 1] },
  { name: 'g', label: 'Percepatan gravitasi', symbol: 'g', unit: 'm/s²', hint: '1 sampai 30. Di Bumi 9,8', slider: [1, 30, 0.1] },
]

export default function SimParabola() {
  const [query] = useSearchParams()
  const [text, setText] = useState(() => {
    const init = (k, fallback) => (query.get(k) ?? fallback).replace('.', ',')
    return { v0: init('v0', '20'), thetaDeg: init('thetaDeg', '30'), h0: init('h0', '0'), g: init('g', '9,8') }
  })
  const [result, setResult] = useState(() => computeParabola(text))
  const [runId, setRunId] = useState(0)
  const { run, errors = {} } = result
  const { tSim, playing, play, pause, reset, speedup } = usePlayback(run?.T ?? 0)

  useEffect(() => {
    if (runId) { reset(); play() }
  }, [runId, reset, play])

  const start = (e) => {
    e.preventDefault()
    const next = computeParabola(text)
    setResult(next)
    if (next.run) setRunId((n) => n + 1)
    else {
      reset()
      // Fokus ke kolom pertama yang salah.
      const first = fields.find((f) => next.errors[f.name])
      if (first) document.getElementById(`f-${first.name}`)?.focus()
    }
  }
  const replay = () => { reset(); setRunId((n) => n + 1) }

  const rows = run && [
    ['Waktu ke puncak (t puncak)', run.tPeak, 's'],
    ['Tinggi maksimum (h maks)', run.hMax, 'm'],
    ['Waktu terbang (T)', run.T, 's'],
    ['Jangkauan (R)', run.R, 'm'],
    ['Kecepatan saat mendarat', run.vImpact, 'm/s'],
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-primary">Gerak parabola</h1>
        <p className="mt-2 text-muted-foreground">Petunjuk: ubah nilai, lalu tekan Jalankan.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-11rem)] lg:self-start lg:overflow-y-auto">
          <Card className="gap-0 py-0">
            <CardHeader className="border-b py-4">
              <CardTitle><h2 className="type-h3 text-primary">Pengaturan</h2></CardTitle>
            </CardHeader>
            <CardContent className="py-5">
              <form id="sim-form" noValidate onSubmit={start} className="space-y-6">
                <nav aria-label="Jenis gerak">
                  <p className="mb-2 text-sm font-semibold">Jenis gerak</p>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                    <Link to="/simulasi/glb" className={segment(false)}>GLB</Link>
                    <Link to="/simulasi/glbb" className={segment(false)}>GLBB</Link>
                    <Link to="/simulasi/parabola" aria-current="page" className={segment(true)}>Parabola</Link>
                  </div>
                </nav>

                <div className="space-y-4">
                  {fields.map((f) => (
                    <NumberField
                      key={f.name}
                      {...f}
                      value={parseDecimal(text[f.name])}
                      initialText={text[f.name]}
                      error={errors[f.name]}
                      onChange={(_, raw) => setText((prev) => ({ ...prev, [f.name]: raw }))}
                    />
                  ))}
                </div>

                {/* Enter-to-run; tombol Jalankan yang terlihat ada di RunControls. */}
                <button type="submit" hidden />
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          {run ? (
            <>
              <Trajectory run={run} t={Math.min(tSim, run.T)} speedup={speedup} />
              <div className="grid gap-6 xl:grid-cols-2">
                <Card className="min-w-0 self-start">
                  <CardHeader>
                    <CardTitle><h2 className="type-h3 text-primary">Tabel hasil</h2></CardTitle>
                    <CardDescription>Dari saat dilempar sampai menyentuh tanah</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableBody>
                        {rows.map(([k, value, u]) => (
                          <TableRow key={k}>
                            <TableHead scope="row" className="h-auto py-2 whitespace-normal">{k}</TableHead>
                            <TableCell className="text-right font-mono tabular-nums"><CountUp value={value} format={(n) => `${fixed(n)} ${u}`} /></TableCell>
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
              Perbaiki isian di Pengaturan, lalu tekan Jalankan untuk melihat animasi dan hasil.
            </div>
          )}
        </div>
      </div>

      <RunControls hasRun={!!run} tEnd={run?.T} {...{ playing, tSim, play, pause, replay }} />
    </div>
  )
}
