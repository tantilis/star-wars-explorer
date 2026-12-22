// How the app caches and retries SWAPI requests.
import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/errors'

// Tell TanStack Query that query errors are ApiErrors, so hooks get a typed `error`.
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
  }
}

/** Retries after the first failure, for transient errors only. */
const MAX_RETRIES = 2

export const defaultQueryOptions = {
  // SWAPI data never changes, so a record fetched once stays fresh for the session.
  staleTime: Infinity,
  // Unused records are dropped from memory after 30 minutes.
  gcTime: 30 * 60 * 1000,
  // Retry network/timeout/5xx failures; a 404 or a bug won't fix itself.
  retry: (failureCount: number, error: Error) =>
    error instanceof ApiError && error.isRetryable && failureCount < MAX_RETRIES,
}

export function createQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: defaultQueryOptions } })
}
