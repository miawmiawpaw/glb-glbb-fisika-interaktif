import { useMemo } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import P5Canvas from '@/sim/P5Canvas.jsx'
import { palette } from '@/sim/palette.js'
import usePlayback from '@/sim/usePlayback.js'

const H = 140
const DURATION = 4
const kinds = {
  glb: { at: (u) => [u, 0], text: 'Jarak antartitik sama: kecepatan tetap.' },
  glbb: { at: (u) => [u * u, 0], text: 'Jarak antartitik makin besar: kecepatan bertambah.' },
  parabola: { at: (u) => [u, 4 * u * (1 - u)], text: 'Mendatar berjalan tetap, tegak naik lalu turun: lintasannya parabola.' },
}

function sketch(p, getProps) {
  p.draw = () => {
    const { at, u } = getProps()
    const pad = 20
    const ground = H - 28
    const pos = (s) => {
      const [x, y] = at(s)
      return [pad + x * (p.width - 2 * pad), ground - 12 - y * (ground - 36)]
    }
    p.clear()
    p.stroke(palette.axis)
    p.strokeWeight(1)
    p.line(pad, ground, p.width - pad, ground)
    // Jejak posisi tiap 1/8 durasi.
    p.fill(255)
    p.stroke(palette.glbb.color)
    p.strokeWeight(1.75)
    for (let s = 0; s < u; s += 1 / 8) p.circle(...pos(s), 11)
    p.noStroke()
    p.fill(palette.object)
    p.circle(...pos(u), 20)
  }
}

export default function MotionDemo({ slug }) {
  const kind = kinds[slug]
  const { tSim, playing, play, pause } = usePlayback(DURATION)
  const u = tSim / DURATION
  const props = useMemo(() => ({ at: kind?.at, u }), [kind, u])
  if (!kind) return null
  return (
    <figure className="overflow-hidden rounded-xl border">
      <P5Canvas sketch={sketch} props={props} height={H} className="bg-grid-mm" />
      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t p-3">
        <span className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">{kind.text}</span>
        <Button type="button" variant="outline" onClick={playing ? pause : play}>
          {playing ? <><Pause data-icon="inline-start" /> Jeda</> : <><Play data-icon="inline-start" /> Putar animasi</>}
        </Button>
      </figcaption>
    </figure>
  )
}
