// One SWAPI record by kind and id, cached for the session.
//
// Layer: hooks. Used by FilmDetailPage (the film, and the selected character)
// and ResourceDetailPage. Depends on the injected SwapiClient, TanStack Query
// and collections.js. A deep link (/people/1 typed or bookmarked) requests just
// that record; collections are only fetched for lists (useResources).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { fromCollection } from './collections'
import { queryKeys } from './queryKeys'

/**
 * @template T the record type, e.g. Film for useResource('films', id)
 * @typedef {object} ResourceResult
 * @property {T | undefined} data undefined until loaded
 * @property {boolean} isLoading
 * @property {boolean} isRetrying true while an automatic retry is under way
 * @property {import('@/api/errors').ApiError | null} error
 * @property {() => void} retry
 */

/**
 * One record. Pass `undefined` as the id to skip fetching (e.g. while no character is selected).
 * Shares its cache entry with useResources, so a record already loaded as a
 * link (or as part of its kind's collection, films list included) is shown at
 * once, with no request. Unknown ids reject with a not-found ApiError.
 * @template {import('@/domain/types').ResourceKind} K
 * @param {K} kind
 * @param {string | undefined} id
 * @returns {ResourceResult<import('@/domain/types').RecordsByKind[K]>}
 */
export function useResource(kind, id) {
  const client = useSwapiClient()
  // The app-wide query cache (the QueryClient from AppProviders), read directly
  // here to look into the kind's collection.
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: queryKeys.resource(kind, id ?? ''),
    // Usually the record's own entry is already filled when its collection
    // arrived (collections.js); this also takes it from a cached collection
    // whose per-record entries have been dropped.
    ...fromCollection(queryClient, kind, id),
    queryFn: ({ signal }) => client.getResource(kind, id ?? '', signal),
    // enabled: false keeps the query idle: hooks can't be called conditionally
    // in React, so "don't fetch yet" is expressed as an option instead.
    enabled: id !== undefined,
  })
  return {
    data: query.data,
    // isLoading (not isPending) is false for a disabled query, so "no id" never shows a spinner.
    isLoading: query.isLoading,
    // A request failed and is being retried automatically (see queryClient.js).
    isRetrying: query.failureCount > 0 && query.fetchStatus === 'fetching',
    error: query.error,
    retry: () => void query.refetch(),
  }
}
