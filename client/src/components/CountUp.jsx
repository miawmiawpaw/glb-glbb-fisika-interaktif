import { useEffect, useState } from 'react'
import { num } from '@/quiz/format.js'

const canAnimate = () => window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ?? false

function useCountUp(value, duration) {
  const target = Number(value)
  const start = () => (Number.isFinite(target) && canAnimate() ? 0 : 1)
  const [p, setP] = useState(start)
  // Reset saat render, bukan di effect: kalau tidak, nilai akhir yang baru tergambar satu frame.
  const [seen, setSeen] = useState(target)
  if (!Object.is(seen, target)) {
    setSeen(target)
    setP(start())
  }
  useEffect(() => {
    if (!Number.isFinite(target) || !canAnimate()) return setP(1)
    let raf, t0
    const step = (now) => {
      t0 ??= now
      const k = Math.min((now - t0) / duration, 1)
      setP(1 - (1 - k) ** 3)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    setP(0)
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return p
}

/** Angka naik dari 0 ke value. Selesai = teks polos format(value); selama animasi pembaca layar dapat nilai akhir. */
export default function CountUp({ value, format = num, duration = 700 }) {
  const p = useCountUp(value, duration)
  if (p >= 1) return format(value)
  return (
    <>
      <span aria-hidden="true">{format(Number(value) * p)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
