import { cn } from 'cn'

/** Kotak placeholder saat data dimuat; ukuran lewat className. Beri role="status" + teks sr-only di pembungkusnya. */
function Skeleton({ className, ...props }) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn('animate-pulse rounded-lg bg-muted', className)} {...props} />
}

export { Skeleton }
