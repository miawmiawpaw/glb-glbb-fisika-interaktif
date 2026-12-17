// Mengacu "Countdown Timer" varian compact (21st.dev id 6067, https://21st.dev/@anubra266/components/countdown-timer).
import { useEffect, useRef, useState } from 'react'
import { Clock, AlarmClock } from 'lucide-react'
import { endAt, secondsLeft } from '@/quiz/time.js'
import { cn } from '@/lib/utils'

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

// Sisa waktu = deadlineAt - serverNow (jam server); `seconds` hanya untuk mockup.
export default function QuizTimer({ deadlineAt, serverNow, seconds, onExpire, running = true, className }) {
  const [end, setEnd] = useState(null)
  const [left, setLeft] = useState(seconds ?? secondsLeft(endAt(deadlineAt, serverNow, 0), 0))
  const expire = useRef(onExpire)
  expire.current = onExpire
  useEffect(() => {
    setEnd(seconds != null ? Date.now() + seconds * 1000 : endAt(deadlineAt, serverNow, Date.now()))
  }, [deadlineAt, serverNow, seconds])
  useEffect(() => {
    if (!running || end == null) return
    let id
    const tick = () => {
      const s = secondsLeft(end, Date.now())
      setLeft(s)
      if (s === 0) {
        clearInterval(id)
        expire.current?.()
      }
    }
    id = setInterval(tick, 500)
    tick()
    return () => clearInterval(id)
  }, [running, end])

  const warn = left < 60
  const Icon = warn ? AlarmClock : Clock
  const minutes = Math.ceil(left / 60)
  return (
    <div
      className={cn(
        'inline-flex min-h-10 flex-wrap items-center gap-2 rounded-full border px-4 text-sm font-medium',
        warn ? 'border-warning-foreground/30 bg-warning-bg text-warning-foreground' : 'border-border bg-background text-foreground',
        className,
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      <span>Sisa waktu</span>
      <span className="font-mono text-base font-bold tabular-nums" aria-hidden="true">{mmss(left)}</span>
      {warn && <span className="font-semibold">· segera kumpulkan</span>}
      {/* Diumumkan per menit saja, bukan tiap detik. */}
      <span className="sr-only" aria-live="polite">
        {left === 0 ? 'Waktu habis' : warn ? 'Kurang dari 1 menit' : `${minutes} menit`}
      </span>
    </div>
  )
}
