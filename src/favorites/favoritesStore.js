// Where favorites are kept between visits. The provider depends on the small
// FavoritesStore interface (dependency inversion): the app uses localStorage,
// tests use memory.
import { z } from 'zod'
import { favoriteSchema } from './favoritesReducer'

const storedFavorites = z.array(favoriteSchema)

/**
 * Where favorites are kept. Implementations: localStorage (the app) and memory
 * (tests). FavoritesStore.contract.test.js checks both.
 * @typedef {object} FavoritesStore
 * @property {() => import('./favoritesReducer').Favorite[]} load
 * @property {(favorites: import('./favoritesReducer').Favorite[]) => void} save
 */

/**
 * Favorites in the browser's localStorage. Storage is user-editable, so what
 * is read back is validated; anything unreadable (corrupt, tampered, storage
 * disabled) falls back to an empty list instead of breaking the app.
 *
 * @param {Storage} storage usually window.localStorage
 * @param {string} [key]
 * @returns {FavoritesStore}
 */
export function createLocalStorageFavoritesStore(storage, key = 'star-wars-explorer:favorites') {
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

/**
 * Favorites held in memory only (tests, or when there is no localStorage).
 * @param {import('./favoritesReducer').Favorite[]} [initial]
 * @returns {FavoritesStore}
 */
export function createMemoryFavoritesStore(initial = []) {
  let favorites = initial
  return {
    load: () => favorites,
    save: (next) => {
      favorites = next
    },
  }
}
