import { useState } from 'react'
import { parseDecimal } from '@glb/physics'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const toText = (v) => (typeof v === 'number' && !Number.isNaN(v) ? String(v).replace('.', ',') : '')
const same = (a, b) => a === b || (Number.isNaN(a) && Number.isNaN(b))

/**
 * Kolom angka: menerima koma/titik, menyimpan teks sendiri (agar "2," tidak hilang), onChange(angka, teks).
 * inputMode="text" untuk besaran yang boleh negatif (keypad desimal iOS tak punya tanda minus).
 * unit: teks satuan (addon) atau elemen (mis. pilihan satuan) + unitLabel untuk label.
 */
export default function NumberField({ name, label, symbol, unit, unitLabel, value, onChange, error, hint, placeholder, inputMode = 'decimal', initialText, slider }) {
  const [text, setText] = useState(() => initialText ?? toText(value))
  // Nilai dari luar berubah (query string, hasil hitung) -> sinkronkan teks.
  const [seen, setSeen] = useState(value)
  if (!same(seen, value)) {
    setSeen(value)
    if (!same(parseDecimal(text), value)) setText(toText(value))
  }
  const id = `f-${name}`
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  const unitText = typeof unit === 'string' ? unit : unitLabel
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-semibold">
        {label} <span className="font-mono font-medium text-primary">({symbol})</span>
        {unitText && <span className="font-mono text-sm font-normal text-muted-foreground">[{unitText}]</span>}
      </Label>
      <div className="flex">
        <div className="relative min-w-0 flex-1">
          <Input
            id={id}
            name={name}
            inputMode={inputMode}
            autoComplete="off"
            value={text}
            placeholder={placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => {
              setText(e.target.value)
              const n = parseDecimal(e.target.value)
              onChange(n, e.target.value)
            }}
            className={`scroll-mb-20 font-mono tabular-nums ${typeof unit === 'string' ? 'pr-16' : ''}`}
          />
          {typeof unit === 'string' && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 flex w-14 items-center justify-center rounded-r-lg border-l bg-muted font-mono text-sm text-muted-foreground">
              {unit}
            </span>
          )}
        </div>
        {typeof unit !== 'string' && unit}
      </div>
      {slider && (
        // Posisi thumb saja yang dijepit; teks ketikan tidak diubah sampai slider digeser.
        <input
          type="range"
          min={slider[0]}
          max={slider[1]}
          step={slider[2]}
          value={Math.min(slider[1], Math.max(slider[0], parseDecimal(text) || 0))}
          aria-label={`Geser ${label.toLowerCase()}`}
          aria-describedby={describedBy}
          aria-valuetext={text.trim() ? [text, unitText].filter(Boolean).join(' ') : 'kosong'}
          onChange={(e) => {
            const n = Number(e.target.value)
            setText(toText(n))
            onChange(n, toText(n))
          }}
          className={`block h-6 w-full cursor-pointer rounded-md accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/80 pointer-coarse:h-11 ${text.trim() ? '' : 'opacity-50'}`}
        />
      )}
      {hint && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="scroll-mb-20 text-sm font-medium text-destructive">{error}</p>}
    </div>
  )
}
