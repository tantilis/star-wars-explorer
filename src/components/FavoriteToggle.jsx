// A star button that adds or removes a favorite. It's a toggle button: a fixed
// name ("Favorite A New Hope") and aria-pressed for the state, so screen
// readers say "Favorite A New Hope, toggle button, pressed".
//
// Layer: components. Used by FilmCard, CharacterSheet, the detail pages and
// FavoritesPage. Depends on two contracts from context: useFavorites() (state
// saved through a FavoritesStore) and useTelemetry() (a Telemetry, possibly a
// no-op). It never touches localStorage or an analytics SDK (dependency inversion).
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFavorites } from '@/favorites/FavoritesContext'
import { cn } from '@/lib/utils'
import { useTelemetry } from '@/telemetry/TelemetryContext'

/**
 * Star button that adds the favorite if missing, removes it if present.
 * Side effects on click: updates the favorites (saved by the store) and sends
 * a "favorite_toggled" telemetry event.
 * @param {{ favorite: import('@/favorites/favoritesReducer').Favorite, className?: string }} props
 *   favorite: what to save (url is the identity; kind and name are for the Favorites page).
 */
export function FavoriteToggle({ favorite, className }) {
  const { isFavorite, toggle } = useFavorites()
  const telemetry = useTelemetry()
  // Derived on every render from the shared state, not kept in local state, so
  // every star for the same record stays in sync.
  const on = isFavorite(favorite.url)
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={on}
      aria-label={`Favorite ${favorite.name}`}
      // Telemetry gets only the kind and direction, not which record.
      onClick={() => {
        toggle(favorite)
        telemetry.trackEvent('favorite_toggled', { kind: favorite.kind, added: !on })
      }}
      // relative z-10 lifts the star above FilmCard's stretched title link, so
      // clicking the star doesn't open the film.
      className={cn('relative z-10 size-10 text-muted-foreground hover:text-gold', className)}
    >
      <Star aria-hidden="true" className={cn('size-5', on && 'fill-gold text-gold')} />
    </Button>
  )
}
