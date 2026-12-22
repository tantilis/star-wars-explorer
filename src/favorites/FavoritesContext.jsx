// App-wide favorites state: React context + useReducer, saved to a
// FavoritesStore after every change.
import { createContext, use, useEffect, useReducer } from 'react'
import { favoritesReducer } from './favoritesReducer'

/**
 * What useFavorites() returns.
 * @typedef {object} FavoritesApi
 * @property {import('./favoritesReducer').Favorite[]} favorites in the order they were added
 * @property {(url: string) => boolean} isFavorite
 * @property {(favorite: import('./favoritesReducer').Favorite) => void} toggle add if missing, remove if present
 * @property {(url: string) => void} remove
 * @property {() => void} clear
 */

/** @type {import('react').Context<FavoritesApi | null>} */
const FavoritesContext = createContext(null)

/**
 * @param {{ store: import('./favoritesStore').FavoritesStore, children: import('react').ReactNode }} props
 */
export function FavoritesProvider({ store, children }) {
  // Lazy initial state: read the store once, on first render.
  const [favorites, dispatch] = useReducer(favoritesReducer, store, (s) => s.load())

  useEffect(() => store.save(favorites), [store, favorites])

  const isFavorite = (url) => favorites.some((f) => f.url === url)
  const api = {
    favorites,
    isFavorite,
    toggle: (favorite) =>
      dispatch(
        isFavorite(favorite.url)
          ? { type: 'remove', url: favorite.url }
          : { type: 'add', favorite },
      ),
    remove: (url) => dispatch({ type: 'remove', url }),
    clear: () => dispatch({ type: 'clear' }),
  }

  return <FavoritesContext value={api}>{children}</FavoritesContext>
}

// The provider and its hook belong together; fast refresh of this file is not a concern.
// oxlint-disable-next-line react/only-export-components
export function useFavorites() {
  const api = use(FavoritesContext)
  if (!api) throw new Error('useFavorites must be used within FavoritesProvider')
  return api
}
