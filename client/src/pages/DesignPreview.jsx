// Pratinjau sistem desain "Catatan Lab" (rute /_design, hanya mode dev).
import { Link } from 'react-router-dom'
import { Users, Trophy, Timer, Info, AlertTriangle, Bold } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Toggle } from '@/components/ui/toggle'
import { Stepper, StepperDescription, StepperIndicator, StepperItem, StepperSeparator, StepperTitle, StepperTrigger } from '@/components/ui/stepper'
import StatCard from '@/components/StatCard'
import QuizTimer from '@/components/QuizTimer'
import TopicCard from '@/components/TopicCard'
import { palette } from '@/sim/palette'

const colors = [
  ['primary', '#1D4ED8', 'Primer, judul, garis grafik', '6,7:1'],
  ['foreground', '#333333', 'Teks utama', '12,6:1'],
  ['muted-foreground', '#5B6270', 'Teks sekunder', '6,1:1'],
  ['orange', '#EA580C', 'Benda bergerak & grafik (bukan teks)', '3,6:1'],
  ['orange-ink', '#C2410C', 'Teks oranye', '5,2:1'],
  ['destructive', '#C81E1E', 'Error', '5,7:1'],
  ['success', '#137A39', 'Berhasil', '5,5:1'],
  ['secondary', '#F3F4F6', 'Latar sorotan', '—'],
  ['border', '#E5E7EB', 'Garis batas', '—'],
]

function Section({ title, children }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b pb-2 text-xl font-extrabold tracking-tight text-primary">{title}</h2>
      {children}
    </section>
  )
}

const steps = ['Pengertian', 'Rumus', 'Grafik', 'Ringkasan']

export default function DesignPreview() {
  return (
    <div className="space-y-12 pb-10">
      <header className="space-y-3">
        <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Sistem desain</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-primary">Catatan Lab</h1>
        <p className="max-w-2xl text-muted-foreground">Latar putih, grid milimeter di area grafik, biru sebagai warna utama, oranye hanya untuk benda bergerak. Bricolage Grotesque untuk judul, Figtree untuk teks, JetBrains Mono untuk angka dan rumus.</p>
        <nav aria-label="Mockup" className="flex flex-wrap gap-2 pt-2">
          <Button asChild variant="outline"><Link to="/_design/beranda">Mockup Beranda</Link></Button>
          <Button asChild variant="outline"><Link to="/_design/simulasi">Mockup Simulasi</Link></Button>
          <Button asChild variant="outline"><Link to="/_design/kuis">Mockup Kuis</Link></Button>
        </nav>
      </header>

      <Section title="Warna (kontras terhadap putih)">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colors.map(([name, hex, use, ratio]) => (
            <li key={name} className="flex items-center gap-3 rounded-xl border p-3">
              <span className="size-12 shrink-0 rounded-lg border" style={{ background: hex }} />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{name}</p>
                <p className="font-mono text-xs text-muted-foreground">{hex} · {ratio}</p>
                <p className="text-xs text-muted-foreground">{use}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Palet simulasi (sim/palette.js)">
        <div className="bg-grid-mm grid gap-4 rounded-xl border p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-2"><span className="block size-10 rounded-full" style={{ background: palette.object }} /><p className="text-sm font-semibold">object</p><p className="font-mono text-xs">{palette.object}</p></div>
          <div className="space-y-2"><svg width="100%" height="40" aria-hidden="true"><line x1="0" x2="200" y1="20" y2="20" stroke={palette.glb.color} strokeWidth="3" strokeDasharray={palette.glb.dash.join(' ')} /></svg><p className="text-sm font-semibold">glb — putus-putus</p><p className="font-mono text-xs">{palette.glb.color} · [{palette.glb.dash.join(', ')}]</p></div>
          <div className="space-y-2"><svg width="100%" height="40" aria-hidden="true"><line x1="0" x2="200" y1="20" y2="20" stroke={palette.glbb.color} strokeWidth="3" /></svg><p className="text-sm font-semibold">glbb — penuh</p><p className="font-mono text-xs">{palette.glbb.color}</p></div>
          <div className="space-y-2"><svg width="100" height="40" aria-hidden="true"><circle cx="12" cy="24" r="6" fill="#fff" stroke={palette.stop.color} strokeWidth="2.5" /><text x="24" y="18" fill={palette.stop.color} fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">{palette.stop.label}</text></svg><p className="text-sm font-semibold">stop + label</p><p className="font-mono text-xs">{palette.stop.color}</p></div>
          <div className="space-y-2"><span className="block h-10 rounded-md border" style={{ background: palette.grid }} /><p className="text-sm font-semibold">grid (biru 8%)</p><p className="font-mono text-xs">{palette.grid}</p></div>
        </div>
      </Section>

      <Section title="Tipografi">
        <div className="space-y-2">
          <p className="text-4xl font-extrabold tracking-tight text-primary">Judul halaman 36/800</p>
          <p className="text-2xl font-bold">Judul bagian 24/700</p>
          <p className="max-w-2xl leading-relaxed">Teks isi 16/400. Benda yang bergerak lurus dengan kecepatan tetap disebut melakukan gerak lurus beraturan.</p>
          <p className="font-mono text-lg text-primary tabular-nums">x = x₀ + v₀t + ½at² → x = 3.600,25 m</p>
        </div>
      </Section>

      <Section title="Tombol, badge, toggle">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Jalankan</Button>
          <Button variant="outline">Jeda</Button>
          <Button variant="secondary">Sekunder</Button>
          <Button variant="ghost">Ulangi</Button>
          <Button variant="destructive">Hapus</Button>
          <Button variant="link">Tautan</Button>
          <Button size="sm">Kecil</Button>
          <Button size="lg">Besar</Button>
          <Button disabled>Nonaktif</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Lulus</Badge><Badge variant="secondary">Draf</Badge><Badge variant="outline">Animasi dipercepat ×24</Badge><Badge variant="destructive">Belum tuntas</Badge>
          <Toggle aria-label="Tebal"><Bold /></Toggle>
          <Toggle variant="outline" defaultPressed>Bandingkan GLB</Toggle>
        </div>
      </Section>

      <Section title="Form">
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="d-v">Kecepatan awal (v₀) [m/s]</Label><Input id="d-v" inputMode="decimal" defaultValue="2,5" className="font-mono" /></div>
          <div className="space-y-1.5">
            <Label htmlFor="d-t">Waktu (t) [s]</Label>
            <Input id="d-t" inputMode="decimal" defaultValue="0" aria-invalid="true" aria-describedby="d-t-err" className="font-mono" />
            <p id="d-t-err" className="flex items-center gap-1 text-sm font-medium text-destructive"><AlertTriangle className="size-4" aria-hidden="true" /> Waktu harus lebih dari 0.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-s">Topik</Label>
            <Select defaultValue="glbb"><SelectTrigger id="d-s" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="glb">GLB</SelectItem><SelectItem value="glbb">GLBB</SelectItem><SelectItem value="parabola">Parabola</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Progres</Label><Progress value={60} aria-label="Progres contoh" className="mt-4" /></div>
        </div>
      </Section>

      <Section title="Alert & dialog">
        <div className="grid gap-3 md:grid-cols-2">
          <Alert><Info /><AlertTitle>Info</AlertTitle><AlertDescription>Jawaban disimpan otomatis setiap kamu mengubahnya.</AlertDescription></Alert>
          <Alert variant="destructive"><AlertTriangle /><AlertTitle>Gagal menyimpan</AlertTitle><AlertDescription>Koneksi terputus. Jawaban disimpan di perangkat ini dulu.</AlertDescription></Alert>
        </div>
        <Dialog>
          <DialogTrigger asChild><Button variant="outline">Buka dialog konfirmasi</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Kumpulkan jawaban?</DialogTitle><DialogDescription>Setelah dikumpulkan, jawaban tidak bisa diubah.</DialogDescription></DialogHeader>
            <DialogFooter><DialogClose asChild><Button variant="outline">Periksa lagi</Button></DialogClose><Button>Ya, kumpulkan</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </Section>

      <Section title="Tabs & tabel">
        <Tabs defaultValue="tabel" className="max-w-xl">
          <TabsList><TabsTrigger value="tabel">Tabel</TabsTrigger><TabsTrigger value="langkah">Langkah</TabsTrigger></TabsList>
          <TabsContent value="tabel">
            <Table className="font-mono tabular-nums">
              <TableHeader><TableRow><TableHead className="font-sans">t (s)</TableHead><TableHead className="text-right font-sans">x (m)</TableHead><TableHead className="text-right font-sans">v (m/s)</TableHead></TableRow></TableHeader>
              <TableBody>{[[0, '0', '30'], [60, '1.575', '22,5'], [120, '2.700', '15']].map(([t, x, v]) => <TableRow key={t}><TableCell>{t}</TableCell><TableCell className="text-right">{x}</TableCell><TableCell className="text-right">{v}</TableCell></TableRow>)}</TableBody>
            </Table>
          </TabsContent>
          <TabsContent value="langkah" className="pt-2 font-mono text-sm">x = x₀ + v₀t + ½at²</TabsContent>
        </Tabs>
      </Section>

      <Section title="Stepper materi (Origin UI)">
        <nav aria-label="Bagian materi"><Stepper defaultValue={2}>
          {steps.map((s, i) => (
            <StepperItem key={s} step={i + 1} className="not-last:flex-1">
              <StepperTrigger className="p-1"><StepperIndicator /><span className="sr-only sm:not-sr-only"><StepperTitle>{s}</StepperTitle><StepperDescription>Bagian {i + 1}</StepperDescription></span></StepperTrigger>
              {i < steps.length - 1 && <StepperSeparator className="mx-3" />}
            </StepperItem>
          ))}
        </Stepper></nav>
      </Section>

      <Section title="Kartu statistik, timer, kartu topik">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={Users} value="32" label="Siswa di kelas" hint="3 bergabung minggu ini" />
          <StatCard icon={Trophy} value="81,5" label="Rata-rata nilai" hint="Ketuntasan 75" />
          <StatCard icon={Timer} value="78%" label="Sudah tuntas" hint="25 dari 32 siswa" />
        </div>
        <div className="flex flex-wrap gap-3">
          <QuizTimer seconds={767} running={false} />
          <QuizTimer seconds={45} running={false} />
        </div>
        <div className="max-w-sm">
          <TopicCard code="01 · GLB" title="Gerak Lurus Beraturan" description="Kecepatan tetap, jarak tiap detik sama." formula="x = x₀ + v·t" progress={60} to="/materi/glb" />
        </div>
      </Section>
      <Separator />
    </div>
  )
}
