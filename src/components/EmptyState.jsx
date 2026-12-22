// Shown when there is nothing to list (e.g. a search with no matches).
//
// Layer: components (presentational: props in, markup out). Used by
// FilmsPage and FavoritesPage. Depends only on an icon.
import { Telescope } from 'lucide-react'

/**
 * A centred "nothing here" message.
 * @param {{ title: string, hint?: string }} props
 *   title: what is empty; hint: optional next step for the user.
 */
export function EmptyState({ title, hint }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center">
      {/* Decorative icon: aria-hidden keeps screen readers on the text. */}
      <Telescope aria-hidden="true" className="size-8 text-muted-foreground" />
      <p className="font-heading text-lg">{title}</p>
      {/* Conditional rendering: `hint && <p/>` renders nothing when there is no hint. */}
      {hint && <p className="text-muted-foreground">{hint}</p>}
    </div>
  )
}
