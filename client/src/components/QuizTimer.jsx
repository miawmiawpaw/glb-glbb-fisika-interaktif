// Mengacu "Countdown Timer" varian compact (21st.dev id 6067, https://21st.dev/@anubra266/components/countdown-timer).
import { useEffect, useState } from 'react'
import { Clock, AlarmClock } from 'lucide-react'
import { cn } from '@/lib/utils'

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function QuizTimer({ seconds, running = true, className }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => setLeft(seconds), [seconds])
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [running])

  const warn = left < 60
  const Icon = warn ? AlarmClock : Clock
  const minutes = Math.ceil(left / 60)
  return (
    <div
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium',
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
