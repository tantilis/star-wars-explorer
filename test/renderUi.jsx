// Renders a component on its own, with just the context it may need: a router
// (for links) and favorites kept in memory. Test infrastructure for the
// components/ layer. No data providers: components receive data as props and
// never fetch, so there is nothing to fake at the API level.
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { createMemoryFavoritesStore } from '@/favorites/favoritesStore'
import { FavoritesProvider } from '@/favorites/FavoritesContext'

/**
 * @param {import('react').ReactElement} ui the component under test
 * @param {object} [options]
 * @param {import('@/favorites/favoritesReducer').Favorite[]} [options.favorites] starred items to start with
 * @param {string} [options.route] the URL the in-memory router starts at
 * @returns Testing Library's render result, plus the favorites `store` so a test can inspect what was saved
 */
export function renderUi(ui, { favorites = [], route = '/' } = {}) {
  const store = createMemoryFavoritesStore(favorites)
  return {
    store,
    // MemoryRouter keeps history in memory (no browser URL), like a test host for routing.
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <FavoritesProvider store={store}>{ui}</FavoritesProvider>
      </MemoryRouter>,
    ),
  }
}
