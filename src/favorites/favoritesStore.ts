// Where favorites are kept between visits. The provider depends on the small
// FavoritesStore interface (dependency inversion): the app uses localStorage,
// tests use memory.
import { z } from 'zod'
import { favoriteSchema, type Favorite } from './favoritesReducer'

export interface FavoritesStore {
  load(): Favorite[]
  save(favorites: Favorite[]): void
}

const storedFavorites = z.array(favoriteSchema)

/**
 * Favorites in the browser's localStorage. Storage is user-editable, so what
 * is read back is validated; anything unreadable (corrupt, tampered, storage
 * disabled) falls back to an empty list instead of breaking the app.
 */
export function createLocalStorageFavoritesStore(
  storage: Storage,
  key = 'star-wars-explorer:favorites',
): FavoritesStore {
  return {
    load() {
      try {
        const parsed = storedFavorites.safeParse(JSON.parse(storage.getItem(key) ?? '[]'))
        return parsed.success ? parsed.data : []
      } catch {
        return []
      }
    },
    save(favorites) {
      try {
        storage.setItem(key, JSON.stringify(favorites))
      } catch {
        // Storage full or blocked (e.g. private mode): favorites last for this visit only.
      }
    },
  }
}

/** Favorites held in memory only (tests, or when there is no localStorage). */
export function createMemoryFavoritesStore(initial: Favorite[] = []): FavoritesStore {
  let favorites = initial
  return {
    load: () => favorites,
    save: (next) => {
      favorites = next
    },
  }
}
