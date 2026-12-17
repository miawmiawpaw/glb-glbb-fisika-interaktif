import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** steps: [{ title, lines: string[] }]; langkah "Hasil" ditonjolkan. */
export default function StepsPanel({ steps, description }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-bold"><h2>Langkah perhitungan</h2></CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ol className="space-y-2.5 font-mono text-sm tabular-nums">
          {steps.map((s, i) => {
            const result = s.title === 'Hasil'
            return (
              <li key={s.title} className={result ? 'rounded-lg border-2 border-primary bg-secondary p-3' : 'rounded-lg border bg-background p-3'}>
                <h3 className="mb-1.5 flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{i + 1}</span>
                  {s.title}
                </h3>
                <div className={`space-y-0.5 break-words ${result ? 'font-bold text-primary' : ''}`}>
                  {s.lines.map((l, j) => <p key={j}>{l}</p>)}
                </div>
              </li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}
