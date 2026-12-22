// Placeholder shapes while data loads. Screen readers hear the label once;
// the skeleton shapes themselves are hidden from them.
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface LoadingGridProps {
  variant: 'cards' | 'list'
  count?: number
  label?: string
}

export function LoadingGrid({ variant, count = 6, label = 'Loading…' }: LoadingGridProps) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className={cn(
          'grid gap-4',
          variant === 'cards' ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2',
        )}
      >
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} className={variant === 'cards' ? 'h-44' : 'h-11'} />
        ))}
      </div>
    </div>
  )
}
