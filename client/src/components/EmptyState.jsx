import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Keadaan kosong. action: { label, to } untuk link atau { label, onClick } untuk tombol. */
export default function EmptyState({ icon: Icon, title, action, className }) {
  return (
    <div className={cn('flex flex-col items-center gap-4 rounded-xl border border-dashed px-6 py-10 text-center', className)}>
      {Icon && (
        <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <p className="type-h3 text-balance text-primary">{title}</p>
      {action && (action.to
        ? <Button asChild><Link to={action.to}>{action.label}</Link></Button>
        : <Button type="button" onClick={action.onClick}>{action.label}</Button>)}
    </div>
  )
}
