// Struktur dari redrob-labs "Hero Section / with media" (21st.dev id 38090), ditulis ulang dengan Tailwind + token Catatan Lab.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function Hero({ eyebrow, title, lede, primary, secondary, note, media }) {
  return (
    <section className="grid items-center gap-10 py-6 md:grid-cols-[1.05fr_1fr] md:py-12 lg:gap-16">
      <div className="max-w-xl">
        {eyebrow && (
          <p className="mb-5 inline-flex items-center gap-2 font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <span aria-hidden="true" className="size-2 rounded-full bg-orange" />
            {eyebrow}
          </p>
        )}
        <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight text-balance text-primary sm:text-5xl lg:text-[3.5rem]">
          {title}
        </h1>
        {lede && <p className="mt-5 text-lg leading-relaxed text-pretty text-muted-foreground">{lede}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          {primary && (
            <Button asChild size="lg">
              <Link to={primary.to}>
                {primary.label}
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          )}
          {secondary && (
            <Link to={secondary.to} className="inline-flex min-h-11 items-center rounded text-sm font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary">
              {secondary.label}
            </Link>
          )}
        </div>
        {note && <p className="mt-6 text-sm text-muted-foreground">{note}</p>}
      </div>
      {media && <figure className="min-w-0">{media}</figure>}
    </section>
  )
}
