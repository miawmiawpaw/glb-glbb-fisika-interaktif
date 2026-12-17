import { useCallback, useEffect, useRef, useState } from 'react'

// REQ-4.3.7: animasi maksimal ~5 s waktu dinding; angka waktu tetap waktu nyata.
export const speedupFor = (durationReal) => Math.max(1, durationReal / 5)

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** tSim = waktu fisika nyata (0..durationReal), maju speedup× lebih cepat dari jam dinding. */
export default function usePlayback(durationReal) {
  const speedup = speedupFor(durationReal)
  const [tSim, setTSim] = useState(0)
  const [playing, setPlaying] = useState(false)
  const tRef = useRef(0)
  const durRef = useRef(durationReal)
  durRef.current = durationReal

  useEffect(() => {
    if (!playing) return
    if (reducedMotion()) {
      // Tanpa gerak: langsung ke keadaan akhir.
      tRef.current = durationReal
      setTSim(durationReal)
      setPlaying(false)
      return
    }
    let raf
    let last = performance.now()
    const frame = (now) => {
      tRef.current = Math.max(0, Math.min(durationReal, tRef.current + ((now - last) / 1000) * speedup))
      last = now
      setTSim(tRef.current)
      if (tRef.current >= durationReal) setPlaying(false)
      else raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [playing, durationReal, speedup])

  const play = useCallback(() => {
    if (tRef.current >= durRef.current) { tRef.current = 0; setTSim(0) }
    setPlaying(true)
  }, [])
  const pause = useCallback(() => setPlaying(false), [])
  const reset = useCallback(() => {
    tRef.current = 0
    setTSim(0)
    setPlaying(false)
  }, [])

  return { tSim, playing, play, pause, reset, speedup }
}
