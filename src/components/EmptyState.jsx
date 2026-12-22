// Shown when there is nothing to list (e.g. a search with no matches).
import { Telescope } from 'lucide-react'

/** @param {{ title: string, hint?: string }} props */
export function EmptyState({ title, hint }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center">
      <Telescope aria-hidden="true" className="size-8 text-muted-foreground" />
      <p className="font-heading text-lg">{title}</p>
      {hint && <p className="text-muted-foreground">{hint}</p>}
    </div>
  )
}
