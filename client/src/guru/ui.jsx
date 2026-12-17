import { useCallback, useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { api } from '@/api.js'
import { errorText, FieldError } from '@/auth/AuthShell.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/** GET /api<path> dengan reload(); data lama tetap tampil selama memuat ulang. */
export function useList(path) {
  const [state, setState] = useState({})
  const [n, setN] = useState(0)
  useEffect(() => {
    let stale = false
    api(path).then((data) => !stale && setState({ data }), (e) => !stale && setState({ error: errorText(e) }))
    return () => { stale = true }
  }, [path, n])
  return [state, useCallback(() => setN((x) => x + 1), [])]
}

/** Jalankan aksi async; simpan error ({ message, fields }) dan status sibuk. */
export function useAction() {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(e)
    }
    setBusy(false)
  }
  return { error, busy, run, fields: error?.fields ?? {} }
}

export function useDirty(value) {
  const [initial] = useState(() => JSON.stringify(value))
  return JSON.stringify(value) !== initial
}

export const leaveOk = () => window.confirm('Perubahan belum disimpan akan hilang. Lanjutkan?')

export function ErrorAlert({ error }) {
  return error ? (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertDescription>{errorText(error)}</AlertDescription>
    </Alert>
  ) : null
}

export function Choice({ id, label, value, onChange, options, error, hint }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-semibold">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}>
          <SelectValue placeholder="Pilih…" />
        </SelectTrigger>
        <SelectContent>
          {options.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}
        </SelectContent>
      </Select>
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

export function TextArea({ id, label, error, rows = 4, ...props }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-semibold">{label}</Label>
      <textarea id={id} rows={rows} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/80 aria-invalid:border-destructive md:text-sm" {...props} />
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

export function useTopics() {
  const [{ data }] = useList('/topics')
  return (data ?? []).map((t) => [String(t.id), t.title])
}

export const row = 'flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between'
export const check = 'flex min-h-11 items-center gap-3 text-sm'
export const box = 'size-5 shrink-0 accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/80'
