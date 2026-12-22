// The Favorites page (pages layer): the films and characters the user starred,
// grouped by kind, with "Remove all". It reads favorites from the
// FavoritesContext (useFavorites), never from localStorage directly: the
// storage sits behind the FavoritesStore contract (dependency inversion).
// Each favorite carries its name, so this page needs no API requests.
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { FavoriteToggle } from '@/components/FavoriteToggle'
import { PageHeading } from '@/components/PageHeading'
import { ResourceLink } from '@/components/ResourceLink'
import { useFavorites } from '@/favorites/FavoritesContext'

/** The sections, in display order. `label` names each list for screen readers. */
const SECTIONS = [
  { kind: 'films', title: 'Films', label: 'Favorite films' },
  { kind: 'people', title: 'Characters', label: 'Favorite characters' },
]

/**
 * Lists every favorite with a link to it and a star to remove it.
 * Side effect: when a removal leaves keyboard focus nowhere, focus moves to the heading.
 */
export function FavoritesPage() {
  // Custom hook (a function starting with "use" that calls other hooks): here
  // it injects the favorites API from context, like a constructor-injected service.
  const { favorites, clear } = useFavorites()
  // useRef: a mutable box that survives re-renders without causing one. Here
  // one holds the <h1> DOM element (like @ViewChild) and one remembers the last count.
  const headingRef = useRef(null)
  const count = favorites.length
  const previousCount = useRef(count)

  // useEffect runs after React has updated the screen. The dependency array
  // [count] means "run again only when count changes" (like ngOnChanges for one value).
  useEffect(() => {
    // Unstarring or "Remove all" removes the very button that had focus, which
    // drops keyboard focus to <body>. Put it on the page heading instead.
    if (count < previousCount.current && document.activeElement === document.body) {
      headingRef.current?.focus()
    }
    previousCount.current = count
  }, [count])

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading title="Favorites" headingRef={headingRef} />
        {/* Conditional rendering: `condition && <X/>` renders X only when the
            condition is true (like *ngIf). */}
        {favorites.length > 0 && (
          <Button variant="outline" size="lg" onClick={clear}>
            Remove all favorites
          </Button>
        )}
      </div>

      {/* A ternary picks one of two branches (like *ngIf ... else). */}
      {favorites.length === 0 ? (
        <EmptyState
          title="No favorites yet"
          hint="Star a film or a character and it will be kept here, even after you close the page."
        />
      ) : (
        // One section per kind; a kind with no favorites renders nothing (null).
        SECTIONS.map(({ kind, title, label }) => {
          const items = favorites.filter((f) => f.kind === kind)
          if (items.length === 0) return null
          return (
            // `key` identifies each item in a list so React can match items
            // between renders (like trackBy in *ngFor). It must be stable and unique.
            <section key={kind} aria-labelledby={`fav-${kind}`} className="flex flex-col gap-3">
              <h2 id={`fav-${kind}`} className="text-2xl font-bold">
                {title}
              </h2>
              <ul aria-label={label} className="grid gap-2 sm:grid-cols-2">
                {items.map((favorite) => (
                  // The URL is the favorite's identity, so it is the key.
                  <li
                    key={favorite.url}
                    className="flex min-h-12 items-center justify-between gap-2 rounded-md border bg-card/80 pl-4"
                  >
                    <ResourceLink url={favorite.url} label={favorite.name} />
                    <FavoriteToggle favorite={favorite} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}
