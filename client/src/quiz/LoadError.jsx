import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

export default function LoadError({ message, onRetry }) {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Alert variant="destructive"><AlertDescription>{message}</AlertDescription></Alert>
      {onRetry && <Button variant="outline" onClick={onRetry}>Coba lagi</Button>}
    </div>
  )
}
