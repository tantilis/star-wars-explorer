// The records another record links to (a film's characters, a planet's
// residents...). Each item loads on its own: loaded items show their name,
// loading items a placeholder, and a failed item an inline retry, so one
// failure never hides the rest.
import { RotateCw } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { idFromUrl } from '@/domain/ids'
import type { ResourceKind, ResourceMap } from '@/domain/types'
import type { ResourceItem } from '@/hooks/useResources'
import { getDefinition } from '@/resources/registry'

export interface RelatedListProps {
  /** Accessible name of the list, e.g. "Characters". */
  label: string
  kind: ResourceKind
  items: ResourceItem[]
  /** If given, items are buttons that call this (e.g. open the character sheet) instead of links. */
  onSelect?: (url: string) => void
}

const chip =
  'inline-flex min-h-11 w-full items-center rounded-md border bg-card/80 px-4 py-2 text-left transition-colors hover:border-gold focus-visible:border-gold'

export function RelatedList({ label, kind, items, onSelect }: RelatedListProps) {
  const definition = getDefinition(kind)
  const singular = definition.singular.toLowerCase()
  // Widen once: the items' records are of this list's kind.
  const nameOf = definition.nameOf as (record: ResourceMap[ResourceKind]) => string

  if (items.length === 0) {
    return <p className="text-muted-foreground">No {definition.plural.toLowerCase()} listed.</p>
  }

  return (
    <ul aria-label={label} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.url}>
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
