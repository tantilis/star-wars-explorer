// Wraps a hook under test in the same providers the app uses: a TanStack Query
// cache and a SwapiClient (usually FakeSwapiClient). Test infrastructure for
// the hooks/ layer; renderWithProviders.jsx reuses createTestQueryClient.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SwapiClientProvider } from '@/api/SwapiClientContext'
import { defaultQueryOptions } from '@/hooks/queryClient'

/**
 * A QueryClient with the app's real caching rules but retries off, so a
 * failing request shows up at once instead of after the retry back-off.
 * @returns {QueryClient}
 */
export function createTestQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { ...defaultQueryOptions, retry: false } } })
}

/**
 * Builds the `wrapper` option for Testing Library's renderHook:
 * renderHook(() => useFilms(), { wrapper: hookWrapper(fake) }).
 * Each call gets a fresh QueryClient, so no cached data leaks between tests.
 * @param {import('@/api/SwapiClient').SwapiClient} client the client the hook will use
 * @returns {(props: { children: import('react').ReactNode }) => import('react').ReactElement}
 */
export function hookWrapper(client) {
  const queryClient = createTestQueryClient()
  // A wrapper component: renderHook renders the hook inside it, passed as `children`.
  return function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <SwapiClientProvider client={client}>{children}</SwapiClientProvider>
      </QueryClientProvider>
    )
  }
}
