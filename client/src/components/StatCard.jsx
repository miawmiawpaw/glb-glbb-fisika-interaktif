// Mengacu "Data Card" (21st.dev id 44017, https://21st.dev/@lailai0916/components/data-card), dibangun dari shadcn Card.
import { Card, CardContent } from '@/components/ui/card'

export default function StatCard({ icon: Icon, value, label, hint }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-4">
        {Icon && (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-primary tabular-nums">{value}</p>
          {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
