// A star button that adds or removes a favorite. It's a toggle button
// (aria-pressed), and its name says exactly what pressing it will do.
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Favorite } from '@/favorites/favoritesReducer'
import { useFavorites } from '@/favorites/FavoritesContext'
import { cn } from '@/lib/utils'

export function FavoriteToggle({
  favorite,
  className,
}: {
  favorite: Favorite
  className?: string
}) {
  const { isFavorite, toggle } = useFavorites()
  const on = isFavorite(favorite.url)
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={on}
      aria-label={
        on ? `Remove ${favorite.name} from favorites` : `Add ${favorite.name} to favorites`
      }
      onClick={() => toggle(favorite)}
      className={cn('relative z-10 size-10 text-muted-foreground hover:text-gold', className)}
    >
      <Star aria-hidden="true" className={cn('size-5', on && 'fill-gold text-gold')} />
    </Button>
  )
}
