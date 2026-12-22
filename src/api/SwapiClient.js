// The contract the rest of the app depends on (dependency inversion): hooks and
// pages ask a SwapiClient for data and never call fetch themselves. The real
// implementation is createHttpSwapiClient (httpSwapiClient.js); tests inject a
// fake with the same three methods. SwapiClient.contract.test.js checks that
// both satisfy this contract.

/**
 * @typedef {object} SwapiClient
 * @property {(signal?: AbortSignal) => Promise<import('@/domain/types').Film[]>} getFilms
 *   All films (SWAPI returns the whole list in one response).
 * @property {(kind: import('@/domain/types').ResourceKind, id: string, signal?: AbortSignal) => Promise<import('@/domain/types').SwapiResource>} getResource
 *   One record by kind and id, e.g. getResource("people", "1").
 * @property {(url: string, signal?: AbortSignal) => Promise<import('@/domain/types').SwapiResource>} getByUrl
 *   One record by the absolute URL SWAPI uses to link records.
 */

/** The method names every SwapiClient must provide (used by the contract test). */
export const SWAPI_CLIENT_METHODS = ['getFilms', 'getResource', 'getByUrl']
