// Generated shadcn/ui primitive (Tailwind); kept as generated apart from Prettier formatting.
import { cn } from 'cn'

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
