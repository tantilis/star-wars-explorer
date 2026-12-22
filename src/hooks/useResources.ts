// Many SWAPI records at once, from the URLs another record links to (e.g. a
// film's characters). Each record is its own query, fetched in parallel and
// cached by kind + id, so one failure never hides the others and each item
// can be retried on its own.
import { useQueries } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { ApiError } from '@/api/errors'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import type { ResourceKind, ResourceMap } from '@/domain/types'
import { queryKeys } from './queryKeys'

export interface ResourceItem<K extends ResourceKind = ResourceKind> {
  url: string
  data?: ResourceMap[K]
  isLoading: boolean
  error: ApiError | null
  retry: () => void
}

export interface ResourcesResult<K extends ResourceKind = ResourceKind> {
  items: ResourceItem<K>[]
  /** True while any item is still loading for the first time. */
  isLoading: boolean
}

export function useResources<K extends ResourceKind = ResourceKind>(
  urls: string[],
): ResourcesResult<K> {
  const client = useSwapiClient()
  const queries = useQueries({
    queries: urls.map((url) => {
      const kind = kindFromUrl(url)
      const id = idFromUrl(url)
      return {
        // A link we can't parse gets its own key and fails without a request.
        queryKey: kind ? queryKeys.resource(kind, id) : ['invalid-link', url],
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          kind
            ? client.getResource(kind as K, id, signal)
            : Promise.reject(new ApiError('http', url, 404)),
      }
    }),
  })

  const items = queries.map((query, i) => ({
    url: urls[i],
    data: query.data as ResourceMap[K] | undefined,
    isLoading: query.isPending,
    error: query.error,
    retry: () => void query.refetch(),
  }))
  return { items, isLoading: items.some((item) => item.isLoading) }
}
