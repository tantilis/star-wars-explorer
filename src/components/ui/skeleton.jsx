// Generated shadcn/ui primitive (Tailwind); kept as generated apart from
// Prettier formatting and the JSDoc prop types, taken from shadcn's TypeScript version.
import { cn } from 'cn'

/** @param {import('react').ComponentProps<'div'>} props */
function Skeleton({ className, ...props }) {
  return (
    <div
      data-slot="skeleton"
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  )
}

export { Skeleton }
