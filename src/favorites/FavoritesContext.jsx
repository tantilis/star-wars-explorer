// App-wide favorites state (favorites layer): React context + useReducer,
// saved to a FavoritesStore after every change. AppProviders mounts the
// provider; FavoritesPage, FavoriteToggle and AppShell read it with
// useFavorites(). It depends on the FavoritesStore contract, never on
// localStorage itself (dependency inversion).
import { createContext, use, useEffect, useReducer } from 'react'
import { favoritesReducer } from './favoritesReducer'

/**
 * What useFavorites() returns.
 * @typedef {object} FavoritesApi
 * @property {readonly import('./favoritesReducer').Favorite[]} favorites in the order they were added
 * @property {(url: string) => boolean} isFavorite whether a record (by its SWAPI URL) is starred
 * @property {(favorite: import('./favoritesReducer').Favorite) => void} toggle add if missing, remove if present
 * @property {(url: string) => void} remove remove one favorite by URL
 * @property {() => void} clear remove every favorite
 */

// The context starts as null so useFavorites() can detect a missing provider.
/** @type {import('react').Context<FavoritesApi | null>} */
const FavoritesContext = createContext(null)

/**
 * Holds the favorites for everything below it, like a singleton service
 * registered in Angular DI or an IServiceCollection.
 * Side effect: saves to `store` after every change (and once on mount).
 * @param {{ store: import('./favoritesStore').FavoritesStore, children: import('react').ReactNode }} props
 *   store: where favorites are loaded from and saved to
 */
export function FavoritesProvider({ store, children }) {
  // useReducer: state that changes only by dispatching actions to a reducer
  // (like an NgRx store scoped to this provider). The third argument is a lazy
  // initialiser: the store is read once, on first render, not on every render.
  const [favorites, dispatch] = useReducer(favoritesReducer, store, (s) => s.load())

  // Persist after React commits each new state. The dependency array means
  // "run when store or favorites changes"; the reducer returns a new array on
  // every real change, so this fires exactly then.
  useEffect(() => store.save(favorites), [store, favorites])

  // Rebuilt on every render; cheap, and the list is small.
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

  // React 19: the context object itself is the provider (<FavoritesContext value>).
  return <FavoritesContext value={api}>{children}</FavoritesContext>
}

/**
 * Custom hook: the favorites API from the nearest FavoritesProvider (the
 * "inject" side of the provider above).
 * @returns {FavoritesApi}
 * @throws {Error} when used outside a FavoritesProvider: a wiring bug, so fail loudly
 */
// The provider and its hook belong together; fast refresh of this file is not a concern.
// oxlint-disable-next-line react/only-export-components
export function useFavorites() {
  // use(Context) reads a context (React 19; same as useContext here).
  const api = use(FavoritesContext)
  if (!api) throw new Error('useFavorites must be used within FavoritesProvider')
  return api
}
