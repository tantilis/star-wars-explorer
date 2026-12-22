// Renders a component on its own, with just the context it may need: a router
// (for links) and favorites kept in memory. No data providers: components
// receive data as props and never fetch.
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import type { Favorite } from '@/favorites/favoritesReducer'
import { createMemoryFavoritesStore } from '@/favorites/favoritesStore'
import { FavoritesProvider } from '@/favorites/FavoritesContext'

export function renderUi(ui: ReactElement, { favorites = [] as Favorite[], route = '/' } = {}) {
  const store = createMemoryFavoritesStore(favorites)
  return {
    store,
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <FavoritesProvider store={store}>{ui}</FavoritesProvider>
      </MemoryRouter>,
    ),
  }
}
