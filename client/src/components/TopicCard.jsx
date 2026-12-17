// Dari shadcn "Card" (21st.dev id 1551) + ide progress dari "Course Design Cards" (21st.dev id 4756).
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

export default function TopicCard({ code, title, description, formula, visual, progress, to }) {
  return (
    <Card className="gap-0 py-0 transition-shadow hover:shadow-lg hover:shadow-primary/5">
      {visual && <div className="bg-grid-mm border-b px-4 py-5">{visual}</div>}
      <CardHeader className="pt-5">
        {code && <p className="font-mono text-xs font-medium text-orange-ink">{code}</p>}
        <CardTitle className="text-lg font-bold text-primary">{title}</CardTitle>
        <CardDescription className="leading-relaxed">{description}</CardDescription>
      </CardHeader>
      <CardContent className="mt-4 flex-1 space-y-4 pb-5">
        {formula && (
          <div className="space-y-1 rounded-lg bg-secondary px-3 py-2.5 font-mono text-sm text-primary tabular-nums">
            {[].concat(formula).map((f) => <p key={f}>{f}</p>)}
          </div>
        )}
        {progress != null && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progres materi</span>
              <span className="font-mono tabular-nums">{progress}%</span>
            </div>
            <Progress value={progress} aria-label={`Progres materi ${title}`} />
          </div>
        )}
      </CardContent>
      <CardFooter className="bg-transparent">
        <Button asChild variant="outline" className="w-full">
          <Link to={to} aria-label={`Mulai belajar ${title}`}>
            Mulai belajar <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
