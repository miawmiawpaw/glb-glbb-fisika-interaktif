import { Pause, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Setelah Jalankan: gagal -> fokus kolom pertama yang salah + tampilkan pesannya; sukses -> di layar kecil gulir ke animasi. */
export function revealRun(next, fields) {
  const first = fields.find((f) => next.errors?.[f.name])
  if (first) document.getElementById(`f-${first.name}`)?.focus()
  // rAF: pesan error / animasi baru ada di DOM setelah React commit.
  requestAnimationFrame(() => {
    if (first) return document.getElementById(`f-${first.name}-error`)?.scrollIntoView?.({ block: 'nearest' })
    if (!next.run || !window.matchMedia?.('(max-width: 1023px)').matches) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('sim-hasil')?.scrollIntoView?.({ behavior: reduce ? 'instant' : 'smooth' })
  })
}

/** Bar aksi yang menempel di dasar layar. Taruh sebagai anak terakhir halaman; Jalankan men-submit form `sim-form`. */
export default function RunControls({ error, hasRun, playing, tSim, tEnd, play, pause, replay }) {
  const idle = playing || tSim === 0 || tSim >= tEnd
  return (
    <div className="sticky bottom-0 z-30 -mx-4 border-t bg-background px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:mx-0">
      {error && <p role="alert" className="mb-2 text-sm font-medium text-destructive">{error}</p>}
      <div className="grid grid-cols-3 gap-2 lg:max-w-lg">
        <Button type="submit" form="sim-form" className="h-11 px-1"><Play data-icon="inline-start" /> Jalankan</Button>
        <Button type="button" variant="outline" className="h-11 px-1" disabled={!hasRun || (!playing && idle)} onClick={playing ? pause : play}>
          {idle
            ? <><Pause data-icon="inline-start" /> Jeda</>
            : <><Play data-icon="inline-start" /> Lanjutkan</>}
        </Button>
        <Button type="button" variant="outline" className="h-11 px-1" disabled={!hasRun} onClick={replay}><RotateCcw data-icon="inline-start" /> Ulangi</Button>
      </div>
    </div>
  )
}
