// Many SWAPI records at once, from the URLs another record links to (e.g. a
// film's characters). Each record is its own query, fetched in parallel and
// cached by kind + id, so one failure never hides the others and each item
// can be retried on its own.
//
// Layer: hooks. Used by pages/RelatedResources.jsx. Depends on the injected
// SwapiClient, TanStack Query, the domain's URL helpers and ApiError.
import { useQueries } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { ApiError } from '@/api/errors'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import { queryKeys } from './queryKeys'

/**
 * One linked record's state.
 * @typedef {object} ResourceItem
 * @property {string} url
 * @property {import('@/domain/types').SwapiResource} [data]
 * @property {boolean} isLoading
 * @property {import('@/api/errors').ApiError | null} error
 * @property {() => void} retry retries just this record
 */

/**
 * Load every record a list of SWAPI links points to.
 * The items come back in the same order as `urls`; each has its own loading
 * and error state. Records already in the cache (from useResource or another
 * list) are not fetched again.
 * @param {string[]} urls SWAPI URLs, in display order
 * @returns {{ items: ResourceItem[], isLoading: boolean }} isLoading is true while any item loads
 */
export function useResources(urls) {
  const client = useSwapiClient()
  // useQueries runs a variable number of queries from one hook call (React
  // hooks can't be called in a loop, so useQuery per URL isn't allowed).
  const queries = useQueries({
    queries: urls.map((url) => {
      const kind = kindFromUrl(url)
      const id = idFromUrl(url)
      return {
        // A link we can't parse gets its own key and fails without a request.
        queryKey: kind ? queryKeys.resource(kind, id) : ['invalid-link', url],
        queryFn: ({ signal }) =>
          kind
            ? client.getResource(kind, id, signal)
            : Promise.reject(new ApiError('http', url, 404)),
      }
    }),
  })

  // Results are in the same order as the queries, so index i matches urls[i].
  const items = queries.map((query, i) => ({
    url: urls[i],
    data: query.data,
    isLoading: query.isPending,
    error: query.error,
    retry: () => void query.refetch(),
  }))
  return { items, isLoading: items.some((item) => item.isLoading) }
}
