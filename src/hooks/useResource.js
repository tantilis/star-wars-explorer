// One SWAPI record by kind and id, cached for the session.
//
// Layer: hooks. Used by FilmDetailPage (the film, and the selected character)
// and ResourceDetailPage. Depends on the injected SwapiClient and TanStack Query.
import { useQuery } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { queryKeys } from './queryKeys'

/**
 * @typedef {object} ResourceResult
 * @property {import('@/domain/types').SwapiResource | undefined} data undefined until loaded
 * @property {boolean} isLoading
 * @property {import('@/api/errors').ApiError | null} error
 * @property {() => void} retry
 */

/**
 * One record. Pass `undefined` as the id to skip fetching (e.g. while no character is selected).
 * Shares its cache entry with useResources, so a record already loaded as a
 * link is shown at once. Unknown ids reject with a not-found ApiError.
 * @param {import('@/domain/types').ResourceKind} kind
 * @param {string | undefined} id
 * @returns {ResourceResult}
 */
export function useResource(kind, id) {
  const client = useSwapiClient()
  const query = useQuery({
    queryKey: queryKeys.resource(kind, id ?? ''),
    queryFn: ({ signal }) => client.getResource(kind, id ?? '', signal),
    // enabled: false keeps the query idle: hooks can't be called conditionally
    // in React, so "don't fetch yet" is expressed as an option instead.
    enabled: id !== undefined,
  })
  return {
    data: query.data,
    // isLoading (not isPending) is false for a disabled query, so "no id" never shows a spinner.
    isLoading: query.isLoading,
    error: query.error,
    retry: () => void query.refetch(),
  }
}
