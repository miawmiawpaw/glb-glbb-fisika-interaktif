import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { ApiError } from '@/api.js'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const linkClass = 'rounded font-semibold text-primary underline underline-offset-4'

export function errorText(e) {
  return e instanceof ApiError ? e.message : 'Tidak bisa terhubung ke server. Cek koneksimu, lalu coba lagi.'
}

export function AuthShell({ title, desc, children, footer }) {
  return (
    <section className="bg-grid-mm rounded-2xl border px-4 py-10 sm:py-14">
      <Card className="mx-auto w-full max-w-md [--card-spacing:--spacing(6)]">
        <CardContent className="space-y-6">
          <div>
            <p className="font-mono text-xs font-medium tracking-wide text-orange-ink uppercase">Akun · Lab Gerak</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-primary">{title}</h1>
            {desc && <p className="mt-2 text-muted-foreground">{desc}</p>}
          </div>
          {children}
          {footer && <p className="text-center text-muted-foreground">{footer}</p>}
        </CardContent>
      </Card>
    </section>
  )
}

export function FieldError({ id, children }) {
  return children ? <p id={id} className="text-sm text-destructive">{children}</p> : null
}

export function Field({ name, label, error, hint, ...props }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name} className="font-semibold">{label}</Label>
      <Input id={name} name={name} required aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined} {...props} />
      {hint && !error && <p id={`${name}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError id={`${name}-error`}>{error}</FieldError>
    </div>
  )
}

// Form dengan status kirim + error dari server ({ error, fields }).
export function AuthForm({ submit, onSubmit, children, ...props }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  async function handle(e) {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setError(null)
    try {
      await onSubmit(Object.fromEntries(new FormData(form)))
    } catch (err) {
      setError(err)
    }
    setBusy(false)
  }
  return (
    <form onSubmit={handle} className="space-y-4" {...props}>
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{errorText(error)}</AlertDescription>
        </Alert>
      )}
      {children(error?.fields ?? {})}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>{submit}</Button>
    </form>
  )
}
