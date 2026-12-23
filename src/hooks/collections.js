// A kind's whole collection as one cached query, and the link from it to each
// record's own cache entry.
//
// Why: swapi.info has no batch endpoint, so a film's 18 characters used to be
// 18 requests. It does return a whole kind in one unpaginated response: GET
// /people is all 82 people (about 45 KB uncompressed, about 4 KB when the CDN
// compresses it), against about 0.7 KB per person. On a phone network every
// request costs a round trip, so one larger download beats many small ones, and
// it pays again later: every record of the kind is then in the cache, so the
// next film's characters, or a character's own page, need no request at all.
// The cost is bytes a page may never show, which is why useResources only asks
// for a collection when at least two records are missing.
//
// Layer: hooks. Used by useFilms, useResource and useResources. Depends on the
// SwapiClient contract, TanStack Query's QueryClient and the query keys.
import { idFromUrl } from '@/domain/ids'
import { queryKeys } from './queryKeys'

/**
 * Options for the query that loads every record of `kind`. When the
 * collection arrives, each record is also stored under its own key
 * (queryKeys.resource), exactly as if it had been fetched on its own, so any
 * list or page already waiting for one of them shows it at once.
 *
 * Films use getFilms (the home page's films list, which already is the films
 * collection and rejects a malformed film as before); every other kind uses
 * getAll, which leaves a malformed record out instead.
 * @template {import('@/domain/types').ResourceKind} K
 * @param {import('@/api/SwapiClient').SwapiClient} client
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 * @param {K} kind
 */
export function collectionQuery(client, queryClient, kind) {
  return {
    queryKey: queryKeys.collection(kind),
    /** @param {{ signal: AbortSignal }} context TanStack Query's; the signal cancels the request */
    queryFn: async ({ signal }) => {
      const records = /** @type {import('@/domain/types').RecordsByKind[K][]} */ (
        await (kind === 'films' ? client.getFilms(signal) : client.getAll(kind, signal))
      )
      for (const record of records) {
        queryClient.setQueryData(queryKeys.resource(kind, idFromUrl(record.url)), record)
      }
      return records
    },
  }
}

/**
 * initialData options for one record's query: the record from its kind's
 * collection, when that collection is already cached. This covers a record
 * query that starts after the collection arrived but whose own entry has gone
 * (an unused entry is dropped after 30 minutes; the collection may still be in
 * use, e.g. the films list on the home page). With staleTime: Infinity the
 * record counts as fresh and is not requested; initialDataUpdatedAt dates it
 * from when the collection arrived.
 * @template {import('@/domain/types').ResourceKind} K
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 * @param {K} kind
 * @param {string | undefined} id
 */
export function fromCollection(queryClient, kind, id) {
  const key = queryKeys.collection(kind)
  return {
    initialData: () =>
      // The cast is the JavaScript spelling of getQueryData<Person[]>: the cache
      // can't know an entry's type; collectionQuery stores K's records here.
      /** @type {import('@/domain/types').RecordsByKind[K][] | undefined} */ (
        queryClient.getQueryData(key)
      )?.find((record) => idFromUrl(record.url) === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(key)?.dataUpdatedAt,
  }
}
