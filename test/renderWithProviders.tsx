// Renders the real app (providers, shell, routes) at a given URL, for
// integration tests. The real HTTP client is used; MSW answers at the network
// level. Retries are off so failures show immediately, and favorites live in
// memory unless a test passes its own store.
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { AppProviders } from '@/app/AppProviders'
import { AppLayout } from '@/app/routes'
import { createMemoryFavoritesStore, type FavoritesStore } from '@/favorites/favoritesStore'
import { createTestQueryClient } from './hookWrapper'

export function renderWithProviders(
  ui: ReactElement | null,
  { route = '/', favoritesStore = createMemoryFavoritesStore() as FavoritesStore } = {},
) {
  const user = userEvent.setup()
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders queryClient={createTestQueryClient()} favoritesStore={favoritesStore}>
        {ui ?? <AppLayout />}
      </AppProviders>
    </MemoryRouter>,
  )
  return { user, ...view }
}
