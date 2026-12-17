import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { ApiError } from '@/api.js'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const linkClass = 'rounded font-semibold text-primary underline underline-offset-4'

export function errorText(e) {
  return e instanceof ApiError ? e.message : 'Tidak bisa terhubung ke server. Cek koneksimu, lalu coba lagi.'
}

export function AuthShell({ title, desc, children, footer }) {
  return (
    <section className="mx-auto grid w-full max-w-md overflow-hidden rounded-3xl border bg-card shadow-xl shadow-primary/10 lg:max-w-5xl lg:grid-cols-2">
      <div className="relative isolate flex min-h-40 items-end bg-primary-deep p-6 sm:min-h-48 lg:min-h-[36rem] lg:p-10">
        <img src="/img/landing/pelari.webp" alt="" className="absolute inset-0 -z-20 size-full object-cover object-[50%_40%]" />
        {/* gelap penuh di area teks agar putih tetap AA */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-primary-deep from-25% via-primary-deep/75 via-55% to-primary-deep/10" />
        <p className="font-heading text-2xl font-bold leading-tight text-balance text-primary-foreground lg:text-4xl">Selangkah demi selangkah, gerak jadi masuk akal.</p>
      </div>
      <div className="flex min-w-0 flex-col justify-center space-y-6 px-6 py-8 sm:px-10 lg:py-12">
          <div>
            <h1 className="text-primary">{title}</h1>
            {desc && <p className="mt-2 text-muted-foreground">{desc}</p>}
          </div>
          {children}
          {footer && <p className="text-center text-muted-foreground">{footer}</p>}
      </div>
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
      {hint && !error && <p id={`${name}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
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
