import { useEffect, useRef } from 'react'

/**
 * Kanvas p5 (instance mode) selebar kontainer. sketch(p, getProps) memasang p.draw;
 * gambar ulang hanya saat props atau lebar berubah. p5 diimpor dinamis (di luar bundle utama & jsdom).
 */
export default function P5Canvas({ sketch, props, height = 200, className = '' }) {
  const host = useRef(null)
  const inst = useRef(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const el = host.current
    let gone = false
    let ro
    import('p5').then(({ default: P5 }) => {
      if (gone) return
      const p = new P5((p) => {
        sketch(p, () => latest.current)
        p.setup = () => {
          p.createCanvas(el.clientWidth || 300, height)
          p.noLoop()
        }
      }, el)
      inst.current = p
      ro = new ResizeObserver(() => {
        const w = el.clientWidth
        if (p.canvas && w && w !== p.width) p.resizeCanvas(w, height)
      })
      ro.observe(el)
      // Kanvas tidak otomatis menggambar ulang saat web font selesai dimuat.
      document.fonts?.ready.then(() => !gone && p.redraw())
    })
    return () => {
      gone = true
      ro?.disconnect()
      inst.current?.remove()
      inst.current = null
    }
  }, [sketch, height])

  useEffect(() => {
    inst.current?.redraw()
  }, [props])

  return <div ref={host} aria-hidden="true" className={`w-full overflow-hidden ${className}`} style={{ height }} />
}
