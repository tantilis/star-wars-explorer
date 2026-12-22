// The films and characters the user starred. Names are stored with each
// favorite, so this page works without any requests.
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { FavoriteToggle } from '@/components/FavoriteToggle'
import { PageHeading } from '@/components/PageHeading'
import { ResourceLink } from '@/components/ResourceLink'
import type { Favorite } from '@/favorites/favoritesReducer'
import { useFavorites } from '@/favorites/FavoritesContext'

const SECTIONS = [
  { kind: 'films', title: 'Films', label: 'Favorite films' },
  { kind: 'people', title: 'Characters', label: 'Favorite characters' },
] as const

export function FavoritesPage() {
  const { favorites, clear } = useFavorites()

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading title="Favorites" />
        {favorites.length > 0 && (
          <Button variant="outline" size="lg" onClick={clear}>
            Remove all favorites
          </Button>
        )}
      </div>

      {favorites.length === 0 ? (
        <EmptyState
          title="No favorites yet"
          hint="Star a film or a character and it will be kept here, even after you close the page."
        />
      ) : (
        SECTIONS.map(({ kind, title, label }) => {
          const items = favorites.filter((f: Favorite) => f.kind === kind)
          if (items.length === 0) return null
          return (
            <section key={kind} aria-labelledby={`fav-${kind}`} className="flex flex-col gap-3">
              <h2 id={`fav-${kind}`} className="text-2xl font-bold">
                {title}
              </h2>
              <ul aria-label={label} className="grid gap-2 sm:grid-cols-2">
                {items.map((favorite) => (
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
