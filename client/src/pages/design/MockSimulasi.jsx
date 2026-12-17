// Mockup statis halaman simulasi (tata letak ala oPhysics/PhET). Grafik & animasi = SVG statis, bukan p5.
import { useState } from 'react'
import { Play, Pause, RotateCcw, Check, Gauge } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Toggle } from '@/components/ui/toggle'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { palette } from '@/sim/palette'
import Plot, { fmt, useWidth } from './Plot'

// Skenario: kereta mengerem. v₀ = 30 m/s, a = −0,125 m/s², t = 240 s → berhenti tepat di t = 240 s.
const v0 = 30, a = -0.125, tEnd = 240, now = 180
const xGlbb = (t) => v0 * t + 0.5 * a * t * t
const vGlbb = (t) => v0 + a * t
const xGlb = (t) => v0 * t

function Field({ id, name, sym, unit, value, hint, signed }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-semibold">
        {name} <span className="font-mono font-medium text-primary">({sym})</span>
      </Label>
      <div className="relative">
        <Input id={id} inputMode={signed ? 'text' : 'decimal'} defaultValue={value} aria-describedby={`${id}-hint`} className="pr-16 font-mono tabular-nums" />
        <span className="pointer-events-none absolute inset-y-0 right-0 flex w-14 items-center justify-center rounded-r-lg border-l bg-muted font-mono text-xs text-muted-foreground">{unit}</span>
      </div>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

function Option({ children, pressed }) {
  const [on, setOn] = useState(pressed)
  return (
    <Toggle variant="outline" pressed={on} onPressedChange={setOn} className="h-auto w-full justify-start gap-2.5 px-3 py-2.5 text-left font-medium data-[state=on]:border-primary/40 data-[state=on]:bg-secondary data-[state=on]:text-primary">
      <span className={`flex size-4 items-center justify-center rounded border ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'}`}>
        {on && <Check className="size-3" strokeWidth={3} />}
      </span>
      {children}
    </Toggle>
  )
}

function Controls() {
  const [mode, setMode] = useState('glbb')
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle className="font-bold">Pengaturan</CardTitle>
        <CardDescription>Ubah nilai, lalu tekan Jalankan.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 py-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Jenis gerak</legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {[['glb', 'GLB'], ['glbb', 'GLBB'], ['parabola', 'Parabola']].map(([k, l]) => (
              <Toggle key={k} pressed={mode === k} onPressedChange={() => setMode(k)} className="h-9 data-[state=on]:bg-background data-[state=on]:text-primary data-[state=on]:font-bold data-[state=on]:shadow-sm">
                {l}
              </Toggle>
            ))}
          </div>
        </fieldset>

        <div className="space-y-4">
          <Field signed id="x0" name="Posisi awal" sym="x₀" unit="m" value="0" hint="−1.000 sampai 1.000" />
          <Field signed id="v0" name="Kecepatan awal" sym="v₀" unit="m/s" value="30" hint="−100 sampai 100" />
          <Field signed id="a" name="Percepatan" sym="a" unit="m/s²" value="−0,125" hint="−50 sampai 50. Negatif = melambat" />
          <Field id="t" name="Waktu" sym="t" unit="s" value="240" hint="Lebih dari 0, maksimal 3.600" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button className="col-span-3"><Play data-icon="inline-start" /> Jalankan</Button>
          <Button variant="outline" className="col-span-2"><Pause data-icon="inline-start" /> Jeda</Button>
          <Button variant="ghost"><RotateCcw data-icon="inline-start" /> Ulangi</Button>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold">Tampilan</legend>
          <Option pressed>Bandingkan dengan GLB</Option>
          <Option pressed>Jejak benda tiap 30 s</Option>
          <Option pressed>Vektor kecepatan</Option>
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="speed" className="text-sm font-semibold">Kecepatan animasi</Label>
          <Select defaultValue="auto">
            <SelectTrigger id="speed" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Otomatis (×24)</SelectItem>
              <SelectItem value="1">Waktu nyata (×1)</SelectItem>
              <SelectItem value="0.5">Lambat (×0,5)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}

function Track() {
  const [ref, w] = useWidth()
  const pad = 32
  const X = (x) => pad + (x / 3600) * (w - pad * 2)
  const ghosts = [0, 30, 60, 90, 120, 150]
  const cx = X(xGlbb(now))
  const arrow = (vGlbb(now) / v0) * 120
  return (
    <div ref={ref} className="bg-grid-mm relative h-[220px] overflow-hidden rounded-xl border">
      <div className="absolute top-3 left-3 rounded-lg border bg-background/95 px-3 py-2 font-mono text-xs leading-5 tabular-nums">
        <div>t = <b className="text-primary">{fmt(now, 1)} s</b></div>
        <div>x = <b className="text-primary">{fmt(xGlbb(now), 1)} m</b></div>
        <div>v = <b className="text-primary">{fmt(vGlbb(now), 1)} m/s</b></div>
      </div>
      <Badge variant="outline" className="absolute top-3 right-3 h-7 gap-1.5 bg-background px-2.5 text-xs">
        <Gauge aria-hidden="true" /> Animasi dipercepat ×24
      </Badge>
      {w > 0 && (
        <svg width={w} height={220} className="absolute inset-0" role="img" aria-label={`Kereta di posisi ${fmt(xGlbb(now))} meter pada t = ${fmt(now)} sekon`}>
          <defs>
            <marker id="panah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L10 5L0 10z" fill={palette.glbb.color} />
            </marker>
          </defs>
          <rect x={pad - 8} y={146} width={w - pad * 2 + 16} height={6} rx={3} fill={palette.axis} fillOpacity=".25" />
          {(w < 520 ? [0, 1200, 2400, 3600] : [0, 600, 1200, 1800, 2400, 3000, 3600]).map((x) => (
            <g key={x} className="font-mono text-xs">
              <line x1={X(x)} x2={X(x)} y1={156} y2={164} stroke={palette.axis} />
              <text x={X(x)} y={178} textAnchor="middle" fill={palette.axis}>{fmt(x)}{x === 3600 ? ' m' : ''}</text>
            </g>
          ))}
          {ghosts.map((t, i) => (
            <rect key={t} x={X(xGlbb(t)) - 15} y={120} width={30} height={20} rx={5} fill="none" stroke={palette.object} strokeOpacity={0.25 + i * 0.08} strokeWidth="1.5" strokeDasharray="3 2" />
          ))}
          <g>
            <rect x={cx - 17} y={118} width={34} height={22} rx={6} fill={palette.object} />
            <rect x={cx + 3} y={123} width={9} height={7} rx={1.5} fill="#fff" fillOpacity=".85" />
            <circle cx={cx - 9} cy={142} r={4} fill={palette.text} />
            <circle cx={cx + 9} cy={142} r={4} fill={palette.text} />
          </g>
          <line x1={cx} x2={cx + arrow} y1={98} y2={98} stroke={palette.glbb.color} strokeWidth={2.5} markerEnd="url(#panah)" />
          <text x={cx + arrow} y={84} textAnchor="end" fill={palette.glbb.color} className="font-mono text-[12px] font-bold">v = {fmt(vGlbb(now), 1)} m/s</text>
        </svg>
      )}
      <p className="absolute bottom-2 left-3 text-xs text-muted-foreground">Kotak putus-putus = posisi tiap 30 s</p>
    </div>
  )
}

const rows = [0, 30, 60, 90, 120, 150, 180, 210, 240]

function Steps() {
  const block = 'rounded-lg border bg-background p-3'
  const head = 'mb-1.5 flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground uppercase'
  const n = (i) => <span className="flex size-5 items-center justify-center rounded-full bg-primary font-mono text-xs text-primary-foreground">{i}</span>
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-bold">Langkah perhitungan</CardTitle>
        <CardDescription>Posisi saat t = 240 s</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5 font-mono text-sm tabular-nums">
        <div className={block}>
          <p className={head}>{n(1)} Diketahui</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5"><li>x₀ = 0 m</li><li>v₀ = 30 m/s</li><li>a = −0,125 m/s²</li><li>t = 240 s</li></ul>
        </div>
        <div className={block}>
          <p className={head}>{n(2)} Rumus</p>
          <p>x = x₀ + v₀·t + ½·a·t²</p>
        </div>
        <div className={block}>
          <p className={head}>{n(3)} Substitusi</p>
          <p>x = 0 + 30 · 240</p>
          <p className="pl-[2ch]">+ ½ · (−0,125) · 240²</p>
          <p>x = 7.200 − 3.600</p>
        </div>
        <div className="rounded-lg border-2 border-primary bg-secondary p-3">
          <p className={head}>{n(4)} Hasil</p>
          <p className="text-base font-bold text-primary">x = 3.600 m</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function MockSimulasi() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Simulasi · GLBB</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-primary md:text-3xl">Kereta mengerem sampai berhenti</h1>
        </div>
        <p className="text-sm text-muted-foreground">Contoh: <span className="font-mono">v₀ = 30 m/s</span>, <span className="font-mono">a = −0,125 m/s²</span></p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start"><Controls /></div>

        <div className="min-w-0 space-y-6">
          <section aria-label="Animasi">
            <Track />
          </section>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-bold">Grafik</CardTitle>
              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><svg width="24" height="6" aria-hidden="true"><line x1="0" x2="24" y1="3" y2="3" stroke={palette.glbb.color} strokeWidth="2.5" /></svg>GLBB (garis penuh)</span>
                <span className="flex items-center gap-1.5"><svg width="24" height="6" aria-hidden="true"><line x1="0" x2="24" y1="3" y2="3" stroke={palette.glb.color} strokeWidth="2.5" strokeDasharray="5 3" /></svg>GLB (putus-putus)</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-orange" aria-hidden="true" />posisi sekarang</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="bg-grid-mm rounded-lg border p-3 pb-0">
                <p className="font-mono text-xs font-bold">x (m)</p>
                <Plot title="Grafik posisi x terhadap waktu t" height={200} xMax={tEnd} yMax={8000} xTicks={[0, 60, 120, 180, 240]} yTicks={[0, 2000, 4000, 6000, 8000]} xLabel="t (s)" cursor={now}
                  series={[{ fn: xGlbb, label: 'GLBB', current: true }, { fn: xGlb, label: 'GLB', dash: palette.glb.dash }]} />
              </div>
              <div className="bg-grid-mm rounded-lg border p-3 pb-0">
                <p className="font-mono text-xs font-bold">v (m/s)</p>
                <Plot title="Grafik kecepatan v terhadap waktu t" height={170} xMax={tEnd} yMax={40} xTicks={[0, 60, 120, 180, 240]} yTicks={[0, 10, 20, 30, 40]} xLabel="t (s)" cursor={now}
                  marker={{ t: 240, y: 0, label: palette.stop.label }}
                  series={[{ fn: vGlbb, label: 'GLBB', current: true, dy: -30 }, { fn: () => v0, label: 'GLB', dash: palette.glb.dash }]} />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-bold">Tabel hasil</CardTitle>
                <CardDescription>GLBB, tiap 30 s</CardDescription>
              </CardHeader>
              <CardContent>
                <Table className="font-mono tabular-nums">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-sans">t (s)</TableHead>
                      <TableHead className="text-right font-sans">x (m)</TableHead>
                      <TableHead className="text-right font-sans">v (m/s)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((t) => (
                      <TableRow key={t} className={t === now ? 'bg-orange-soft' : ''}>
                        <TableCell>{fmt(t)}{t === now && <span className="ml-2 font-sans text-xs text-orange-ink">sekarang</span>}</TableCell>
                        <TableCell className="text-right">{fmt(xGlbb(t))}</TableCell>
                        <TableCell className="text-right">{fmt(vGlbb(t))}{t === 240 && <span className="ml-2 font-sans text-xs font-semibold text-destructive">berhenti</span>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Steps />
          </div>
        </div>
      </div>
    </div>
  )
}
