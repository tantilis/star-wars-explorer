// Many SWAPI records of one kind at once, from the URLs another record links to
// (e.g. a film's characters).
//
// How they load: when two or more of them are not cached yet, the kind's whole
// collection is fetched in one request (collections.js explains the trade-off:
// one ~45 KB download instead of 18 small ones, and later pages served from the
// cache) and every record is cached from it. Each record still has its own
// query, so each item keeps its own loading and error state: a record the
// collection didn't deliver (left out because it failed validation, or the
// collection request itself failed) is then requested on its own, and if that
// fails too, only that item shows an error with its own retry. One failure
// never hides the others.
//
// Layer: hooks. Used by pages/RelatedResources.jsx. Depends on the injected
// SwapiClient, TanStack Query, collections.js, the domain's URL helpers and
// ApiError.
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { ApiError } from '@/api/errors'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import { collectionQuery, fromCollection } from './collections'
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
 * Load every record a list of SWAPI links points to, all of one kind.
 * The items come back in the same order as `urls`; each has its own loading
 * and error state. Records already in the cache (from useResource, another
 * list or an earlier collection) are not fetched again.
 * @param {import('@/domain/types').ResourceKind} kind what every URL points to, e.g. "people"
 * @param {string[]} urls SWAPI URLs, in display order
 * @returns {{ items: ResourceItem[], isLoading: boolean }} isLoading is true while any item loads
 */
export function useResources(kind, urls) {
  const client = useSwapiClient()
  const queryClient = useQueryClient()
  // A link that isn't a record of this kind gets id null and fails without a request.
  const ids = urls.map((url) => (kindFromUrl(url) === kind ? idFromUrl(url) : null))

  // The collection is worth its size only when it saves requests: two or more
  // records not cached yet. A single one (a character's homeworld) is fetched
  // on its own. Read on every render; once the collection has filled the
  // cache, nothing is missing and the collection query goes idle again.
  const missing = ids.filter(
    (id) => id !== null && queryClient.getQueryData(queryKeys.resource(kind, id)) === undefined,
  ).length
  const collection = useQuery({
    ...collectionQuery(client, queryClient, kind),
    enabled: missing > 1,
  })
  // On its way (or paused while offline): the single-record queries wait, so a
  // cold page makes one request rather than one per record. Once it has
  // succeeded or failed, whatever is still missing is requested on its own.
  const awaitingCollection = collection.isPending && collection.fetchStatus !== 'idle'

  // useQueries runs a variable number of queries from one hook call (React
  // hooks can't be called in a loop, so useQuery per URL isn't allowed).
  const queries = useQueries({
    queries: urls.map((url, i) => {
      const id = ids[i]
      if (id === null) {
        // Its own key, and a rejection without a request.
        return {
          queryKey: ['invalid-link', url],
          queryFn: () => Promise.reject(new ApiError('http', url, 404)),
        }
      }
      return {
        queryKey: queryKeys.resource(kind, id),
        ...fromCollection(queryClient, kind, id),
        queryFn: ({ signal }) => client.getResource(kind, id, signal),
        enabled: !awaitingCollection,
      }
    }),
  })

  // Results are in the same order as the queries, so index i matches urls[i].
  const items = queries.map((query, i) => ({
    url: urls[i],
    data: query.data,
    // isPending, not isLoading: a record waiting for the collection (its query
    // is disabled for now) still shows as loading.
    isLoading: query.isPending,
    error: query.error,
    retry: () => void query.refetch(),
  }))
  return { items, isLoading: items.some((item) => item.isLoading) }
}
