// All films, cached for the session.
//
// Layer: hooks. Used by pages/FilmsPage.jsx. Depends on the injected
// SwapiClient (via context), TanStack Query and collections.js; never on fetch
// directly. The films list is the films collection (collections.js), so each
// film is also cached on its own and opening one from the list needs no request.
//
// Custom hook: a plain function whose name starts with "use" and that calls
// other hooks. It packages data access for components, much like an Angular
// service method returning an observable, but it re-renders the caller itself.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { collectionQuery } from './collections'

/**
 * @typedef {object} FilmsResult
 * @property {import('@/domain/types').Film[] | undefined} films undefined until loaded
 * @property {boolean} isLoading true until the first answer arrives
 * @property {boolean} isRetrying true while an automatic retry is under way
 * @property {import('@/api/errors').ApiError | null} error
 * @property {() => void} retry fetch again (e.g. from an error panel)
 */

/**
 * Load all films. Fetched once per session (staleTime: Infinity) and shared by
 * every component that calls it; errors arrive as ApiError, after the retry
 * rule in queryClient.js has run.
 * @returns {FilmsResult}
 */
export function useFilms() {
  const client = useSwapiClient()
  const queryClient = useQueryClient()
  // useQuery fetches on first use, caches under the key, and re-renders this
  // component when the state changes (loading -> data or error). The query's
  // function forwards TanStack Query's AbortSignal, so an abandoned request is
  // cancelled.
  const query = useQuery(collectionQuery(client, queryClient, 'films'))
  // A small app-specific result, so pages don't depend on TanStack's full API.
  return {
    films: query.data,
    isLoading: query.isPending,
    // A request failed and is being retried automatically (see queryClient.js).
    isRetrying: query.failureCount > 0 && query.fetchStatus === 'fetching',
    error: query.error,
    retry: () => void query.refetch(), // void: discard the promise, so retry() returns nothing
  }
}
