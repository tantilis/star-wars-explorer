// The records another record links to (a film's characters, a planet's
// residents...). Each item loads on its own: loaded items show their name,
// loading items a placeholder, and a failed item an inline retry, so one
// failure never hides the rest.
//
// Layer: components. Rendered by FilmDetailPage and ResourceDetailPage through
// pages/RelatedResources.jsx, which loads each URL with useResources and
// passes the results in as `items`. Labels, names and routes come from the
// resource registry, so one component serves every kind (open/closed).
import { RotateCw } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { idFromUrl } from '@/domain/ids'
import { getDefinition } from '@/resources/registry'

// Shared classes for the button and link variants of an item (44px min touch target).
const chip =
  'inline-flex min-h-11 w-full items-center rounded-md border bg-card/80 px-4 py-2 text-left transition-colors hover:border-gold focus-visible:border-gold'

/**
 * The list of related records, each in its own state (loaded, loading or failed).
 * @param {{ label: string, kind: import('@/domain/types').ResourceKind, items: import('@/hooks/useResources').ResourceItem[], onSelect?: (url: string) => void }} props
 *   label: the list's accessible name. kind: the kind of every item.
 *   onSelect: if given, loaded items are buttons that call it with the URL
 *   (e.g. to open the character sheet); otherwise they link to their page.
 */
export function RelatedList({ label, kind, items, onSelect }) {
  const definition = getDefinition(kind)
  const singular = definition.singular.toLowerCase()
  // Every item is of this list's kind, so one registry entry names them all.
  const nameOf = definition.nameOf

  // Early return for an empty list: a sentence instead of an empty <ul>.
  if (items.length === 0) {
    return <p className="text-muted-foreground">No {definition.plural.toLowerCase()} listed.</p>
  }

  return (
    <ul aria-label={label} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {/* key: the record's URL, React's identity for the item (Angular's trackBy). */}
      {items.map((item) => (
        <li key={item.url}>
          {/* Nested ternaries choose the item's state: loaded (button or link),
              failed (inline retry for this item only), or still loading. */}
          {item.data ? (
            onSelect ? (
              <button type="button" className={chip} onClick={() => onSelect(item.url)}>
                {nameOf(item.data)}
              </button>
            ) : (
              <Link to={definition.path(idFromUrl(item.url))} className={chip}>
                {nameOf(item.data)}
              </Link>
            )
          ) : item.error ? (
            <div className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-destructive/60 px-4 py-1.5">
              <span className="text-sm text-destructive">Couldn&apos;t load this {singular}.</span>
              {/* The aria-label says what is retried; "Retry" alone is ambiguous in a list. */}
              <Button
                variant="ghost"
                size="lg"
                aria-label={`Retry loading ${singular}`}
                onClick={item.retry}
              >
                <RotateCw aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : (
            <div className="min-h-11">
              <span className="sr-only">Loading {singular}…</span>
              <Skeleton aria-hidden="true" className="h-11 w-full" />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
