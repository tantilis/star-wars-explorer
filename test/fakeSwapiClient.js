// An in-memory SwapiClient for the hook tests. Test infrastructure:
// it implements the api/ layer's SwapiClient contract from the captured
// fixtures and is injected with <SwapiClientProvider client={fake}> (see
// hookWrapper.jsx). Because hooks depend only on the contract, a test swaps the
// HTTP client for this one without touching production code (dependency
// inversion; Liskov substitution is pinned by SwapiClient.contract.test.js).

import { ApiError } from '@/api/errors'
import { idFromUrl, isResourceKind, kindFromUrl } from '@/domain/ids'
import { collection, films, fixture } from './fixtures'

/**
 * Fake SwapiClient. Answers from the fixtures, records every call, and can be
 * told to fail a given request. Unknown records reject with a 404 ApiError,
 * like the real client.
 */
export class FakeSwapiClient {
  /**
   * Every call made, so tests can count requests: "films" (getFilms or
   * getAll("films")), "people" (getAll), "people/1" (getResource, getByUrl).
   */
  calls = []
  /** Keys ("films", "people" or "people/1") that should fail, with the error to throw. */
  failures = new Map()
  /** Records ("people/2") that getAll leaves out of their collection, as if never delivered. */
  leftOut = new Set()

  /** @returns {Promise<import('@/domain/types').Film[]>} all films, or the configured failure */
  async getFilms() {
    this.calls.push('films')
    const failure = this.failures.get('films')
    if (failure) throw failure
    return films
  }

  /**
   * @template {import('@/domain/types').ResourceKind} K
   * @param {K} kind e.g. "people"
   * @returns {Promise<import('@/domain/types').RecordsByKind[K][]>} every fixture of the kind
   *   (minus `leftOut`), the configured failure, or a 404 ApiError for an unknown kind
   */
  async getAll(kind) {
    this.calls.push(kind)
    const failure = this.failures.get(kind)
    if (failure) throw failure
    if (!isResourceKind(kind)) throw new ApiError('http', kind, 404)
    return collection(kind).filter(
      (record) => !this.leftOut.has(`${kind}/${idFromUrl(record.url)}`),
    )
  }

  /**
   * @template {import('@/domain/types').ResourceKind} K
   * @param {K} kind e.g. "people"
   * @param {string} id e.g. "1"
   * @returns {Promise<import('@/domain/types').RecordsByKind[K]>} the fixture record, the configured failure, or a 404 ApiError
   */
  async getResource(kind, id) {
    const key = `${kind}/${id}`
    this.calls.push(key)
    const failure = this.failures.get(key)
    if (failure) throw failure
    const record = fixture(kind, id)
    if (!record) throw new ApiError('http', key, 404)
    return record
  }

  /**
   * Follows a SWAPI link ("https://swapi.info/api/people/1") by delegating to
   * getResource, so calls and failures are keyed the same way.
   * @param {string} url
   */
  async getByUrl(url) {
    const kind = kindFromUrl(url)
    if (!kind) throw new ApiError('http', url, 404)
    return this.getResource(kind, idFromUrl(url))
  }
}
