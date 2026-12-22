// Wraps a hook under test in the same providers the app uses, with a fresh
// QueryClient per test (so no cache leaks between tests) and retries off.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SwapiClientProvider } from '@/api/SwapiClientContext'
import { defaultQueryOptions } from '@/hooks/queryClient'

export function createTestQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { ...defaultQueryOptions, retry: false } } })
}

export function hookWrapper(client) {
  const queryClient = createTestQueryClient()
  return function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <SwapiClientProvider client={client}>{children}</SwapiClientProvider>
      </QueryClientProvider>
    )
  }
}
