// Placeholder shapes while data loads. Screen readers hear the label once;
// the skeleton shapes themselves are hidden from them.
//
// Layer: components (presentational). Used by the pages while a query is
// loading. Depends only on the generated Skeleton primitive.
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * A busy region with `count` placeholder shapes.
 * @param {{ variant: 'cards' | 'list', count?: number, label?: string }} props
 *   variant: tall card shapes or short list rows. label: what screen readers hear.
 */
export function LoadingGrid({ variant, count = 6, label = 'Loading…' }) {
  return (
    // role="status" is a polite live region; aria-busy marks the area as still loading.
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className={cn(
          'grid gap-4',
          variant === 'cards' ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2',
        )}
      >
        {/* Index keys are fine: the placeholders never reorder. */}
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} className={variant === 'cards' ? 'h-44' : 'h-11'} />
        ))}
      </div>
    </div>
  )
}
