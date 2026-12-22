// Where favorites are kept between visits (favorites layer). FavoritesProvider
// depends on the small FavoritesStore contract, not on localStorage (dependency
// inversion): AppProviders gives it the localStorage store, tests give it the
// memory store. Both are checked by FavoritesStore.contract.test.js (Liskov:
// either can stand in for the other). Depends on zod and the Favorite schema.
import { z } from 'zod'
import { favoriteSchema } from './favoritesReducer'

const storedFavorites = z.array(favoriteSchema)

/**
 * The storage contract, like a C# interface with two methods. Implementations:
 * localStorage (the app) and memory (tests). Both must be synchronous and must
 * never throw.
 * @typedef {object} FavoritesStore
 * @property {() => import('./favoritesReducer').Favorite[]} load the saved favorites, or [] if none
 * @property {(favorites: import('./favoritesReducer').Favorite[]) => void} save replace what is saved
 */

/**
 * Favorites in the browser's localStorage, as JSON under one key. Storage is
 * user-editable, so what is read back is validated against the Favorite
 * schema; anything unreadable (corrupt, tampered, storage disabled) falls back
 * to an empty list instead of breaking the app.
 *
 * @param {Storage} storage usually window.localStorage (a parameter so tests can pass a broken one)
 * @param {string} [key] the localStorage key
 * @returns {FavoritesStore}
 */
export function createLocalStorageFavoritesStore(storage, key = 'star-wars-explorer:favorites') {
  return {
    load() {
      // getItem can throw (storage blocked) and JSON.parse can throw (corrupt
      // text); safeParse rejects a wrong shape. All three end in [].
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
 * Lost when the page closes.
 * @param {import('./favoritesReducer').Favorite[]} [initial] what load() returns until the first save
 * @returns {FavoritesStore}
 */
export function createMemoryFavoritesStore(initial = []) {
  // A closure variable: private state, like a private field on a class instance.
  let favorites = initial
  return {
    load: () => favorites,
    save: (next) => {
      favorites = next
    },
  }
}
