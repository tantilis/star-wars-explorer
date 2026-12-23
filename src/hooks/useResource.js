// One SWAPI record by kind and id, cached for the session.
//
// Layer: hooks. Used by FilmDetailPage (the film, and the selected character)
// and ResourceDetailPage. Depends on the injected SwapiClient and TanStack Query.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { idFromUrl } from '@/domain/ids'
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
 * link is shown at once. A film already in the films list (useFilms) is taken
 * from that list instead of being requested again. Unknown ids reject with a
 * not-found ApiError.
 * @template {import('@/domain/types').ResourceKind} K
 * @param {K} kind
 * @param {string | undefined} id
 * @returns {ResourceResult<import('@/domain/types').RecordsByKind[K]>}
 */
export function useResource(kind, id) {
  const client = useSwapiClient()
  // The app-wide query cache (the QueryClient from AppProviders), read directly
  // here to look into the films list's cache entry.
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: queryKeys.resource(kind, id ?? ''),
    // Seed a film from the films list when that list is already cached: the
    // list holds complete film records, so list → film needs no request. With
    // staleTime: Infinity the seeded record counts as fresh and is not
    // refetched; initialDataUpdatedAt dates it from when the list arrived.
    initialData: () =>
      kind === 'films'
        ? // The cast is the JavaScript spelling of getQueryData<Film[]>: the
          // cache can't know an entry's type, and useFilms stores films here.
          // Written as K's record type: here kind is 'films', so K's record is
          // Film, but TypeScript doesn't carry a value check over to K.
          /** @type {import('@/domain/types').RecordsByKind[K][] | undefined} */ (
            queryClient.getQueryData(queryKeys.films())
          )?.find((film) => idFromUrl(film.url) === id)
        : undefined,
    initialDataUpdatedAt: () => queryClient.getQueryState(queryKeys.films())?.dataUpdatedAt,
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
