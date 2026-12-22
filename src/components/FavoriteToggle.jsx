// A star button that adds or removes a favorite. It's a toggle button: a fixed
// name ("Favorite A New Hope") and aria-pressed for the state, so screen
// readers say "Favorite A New Hope, toggle button, pressed".
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFavorites } from '@/favorites/FavoritesContext'
import { cn } from '@/lib/utils'
import { useTelemetry } from '@/telemetry/TelemetryContext'

/** @param {{ favorite: import('@/favorites/favoritesReducer').Favorite, className?: string }} props */
export function FavoriteToggle({ favorite, className }) {
  const { isFavorite, toggle } = useFavorites()
  const telemetry = useTelemetry()
  const on = isFavorite(favorite.url)
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={on}
      aria-label={`Favorite ${favorite.name}`}
      onClick={() => {
        toggle(favorite)
        telemetry.trackEvent('favorite_toggled', { kind: favorite.kind, added: !on })
      }}
      className={cn('relative z-10 size-10 text-muted-foreground hover:text-gold', className)}
    >
      <Star aria-hidden="true" className={cn('size-5', on && 'fill-gold text-gold')} />
    </Button>
  )
}
