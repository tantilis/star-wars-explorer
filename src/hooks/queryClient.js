// How the app caches and retries SWAPI requests.
import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/errors'

/** Retries after the first failure, for transient errors only. */
const MAX_RETRIES = 2

export const defaultQueryOptions = {
  // SWAPI data never changes, so a record fetched once stays fresh for the session.
  staleTime: Infinity,
  // Unused records are dropped from memory after 30 minutes.
  gcTime: 30 * 60 * 1000,
  // Retry network/timeout/5xx failures; a 404 or a bug won't fix itself.
  retry: (failureCount, error) =>
    error instanceof ApiError && error.isRetryable && failureCount < MAX_RETRIES,
}

export function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: defaultQueryOptions } })
}
