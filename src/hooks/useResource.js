// One SWAPI record by kind and id, cached for the session.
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
 * @param {import('@/domain/types').ResourceKind} kind
 * @param {string | undefined} id
 * @returns {ResourceResult}
 */
export function useResource(kind, id) {
  const client = useSwapiClient()
  const query = useQuery({
    queryKey: queryKeys.resource(kind, id ?? ''),
    queryFn: ({ signal }) => client.getResource(kind, id ?? '', signal),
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
