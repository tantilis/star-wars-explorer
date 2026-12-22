// App-wide favorites state: React context + useReducer, saved to a
// FavoritesStore after every change.
import { createContext, use, useEffect, useReducer, type ReactNode } from 'react'
import { favoritesReducer, type Favorite } from './favoritesReducer'
import type { FavoritesStore } from './favoritesStore'

export interface FavoritesApi {
  favorites: Favorite[]
  isFavorite: (url: string) => boolean
  /** Add if missing, remove if present. */
  toggle: (favorite: Favorite) => void
  remove: (url: string) => void
  clear: () => void
}

const FavoritesContext = createContext<FavoritesApi | null>(null)

export function FavoritesProvider({
  store,
  children,
}: {
  store: FavoritesStore
  children: ReactNode
}) {
  // Lazy initial state: read the store once, on first render.
  const [favorites, dispatch] = useReducer(favoritesReducer, store, (s) => s.load())

  useEffect(() => store.save(favorites), [store, favorites])

  const isFavorite = (url: string) => favorites.some((f) => f.url === url)
  const api: FavoritesApi = {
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
export function useFavorites(): FavoritesApi {
  const api = use(FavoritesContext)
  if (!api) throw new Error('useFavorites must be used within FavoritesProvider')
  return api
}
