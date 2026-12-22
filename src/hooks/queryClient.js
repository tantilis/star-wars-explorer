// How the app caches and retries SWAPI requests.
//
// Layer: hooks (data access through TanStack Query). createQueryClient() is
// called once in app/AppProviders.jsx; test wrappers reuse defaultQueryOptions
// with retries turned off. Depends on TanStack Query and ApiError.
//
// TanStack Query is the app's data cache: components ask for data by key, and
// it decides whether to fetch, reuse, retry or drop it (comparable to a typed
// MemoryCache plus Polly policies in .NET).
import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/errors'

/** Retries after the first failure, for transient errors only. */
const MAX_RETRIES = 2

/**
 * Default options for every query: cache forever while in use, forget after
 * 30 idle minutes, retry only transient failures. Exported so tests can build
 * their own QueryClient with the same rules.
 */
export const defaultQueryOptions = {
  // SWAPI data never changes, so a record fetched once stays fresh for the session.
  staleTime: Infinity,
  // Unused records are dropped from memory after 30 minutes.
  gcTime: 30 * 60 * 1000,
  // Retry network and 5xx failures; a 404 or a bug won't fix itself.
  // Timeouts aren't retried either: the user has already waited the full
  // timeout (10 s), and three attempts would mean half a minute of skeleton.
  // failureCount is 0 after the first failure, so this allows two retries
  // (three attempts), spaced by TanStack's default backoff (1 s, then 2 s).
  retry: (failureCount, error) =>
    error instanceof ApiError &&
    error.isRetryable &&
    error.kind !== 'timeout' &&
    failureCount < MAX_RETRIES,
}

/**
 * A new QueryClient (the cache itself) with the app's defaults.
 * @returns {QueryClient}
 */
export function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: defaultQueryOptions } })
}
