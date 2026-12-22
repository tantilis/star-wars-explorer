// Renders the real app (providers, shell, routes) at a given URL, for the
// integration tests in test/integration/. The real HTTP client is used and MSW
// answers at the network level (test/msw/handlers.js), so everything from the
// page down to fetch runs unchanged. Retries are off so failures show
// immediately, and favorites live in memory unless a test passes its own store.
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { AppProviders } from '@/app/AppProviders'
import { AppLayout } from '@/app/routes'
import { createMemoryFavoritesStore } from '@/favorites/favoritesStore'
import { createTestQueryClient } from './hookWrapper'

/**
 * @param {import('react').ReactElement | null} ui what to render inside the
 *   providers; null renders the whole app (<AppLayout />). Tests pass their
 *   own tree to add a helper (e.g. a Back button) next to the app.
 * @param {object} [options]
 * @param {string} [options.route] the starting URL, e.g. "/films/1" or "/?q=hope"
 * @param {import('@/favorites/favoritesStore').FavoritesStore} [options.favoritesStore]
 *   pass a localStorage store to test persistence across a "reload"
 * @param {import('@/telemetry/createTelemetry').Telemetry} [options.telemetry]
 *   e.g. createFakeTelemetry(); omitted, AppProviders creates the default one
 * @param {import('@tanstack/react-query').QueryClient} [options.queryClient]
 *   defaults to a fresh client with retries off; pass one to test retry behavior
 * @returns Testing Library's render result plus `user`, a userEvent session
 *   that types and clicks like a real user (focus, key events, pointer events)
 */
export function renderWithProviders(
  ui,
  {
    route = '/',
    favoritesStore = createMemoryFavoritesStore(),
    telemetry,
    queryClient = createTestQueryClient(),
  } = {},
) {
  const user = userEvent.setup()
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders queryClient={queryClient} favoritesStore={favoritesStore} telemetry={telemetry}>
        {ui ?? <AppLayout />}
      </AppProviders>
    </MemoryRouter>,
  )
  return { user, ...view }
}
