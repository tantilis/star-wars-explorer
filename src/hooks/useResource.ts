// One SWAPI record by kind and id, cached for the session.
import { useQuery } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import type { ApiError } from '@/api/errors'
import type { ResourceKind, ResourceMap } from '@/domain/types'
import { queryKeys } from './queryKeys'

export interface ResourceResult<K extends ResourceKind> {
  data: ResourceMap[K] | undefined
  isLoading: boolean
  error: ApiError | null
  retry: () => void
}

/** Pass `undefined` as the id to skip fetching (e.g. while no character is selected). */
export function useResource<K extends ResourceKind>(
  kind: K,
  id: string | undefined,
): ResourceResult<K> {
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
