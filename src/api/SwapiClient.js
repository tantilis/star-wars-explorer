// The contract the rest of the app depends on (dependency inversion): hooks and
// pages ask a SwapiClient for data and never call fetch themselves. The real
// implementation is createHttpSwapiClient (httpSwapiClient.js); tests inject a
// fake with the same four methods. SwapiClient.contract.test.js checks that
// both satisfy this contract.
//
// Layer: api. This is the JavaScript stand-in for a C# interface (ISwapiClient):
// a JSDoc typedef for the editor plus a list of method names for the contract
// test, since JavaScript has no interfaces to check at compile time. Hooks get
// an implementation through SwapiClientContext. No dependencies.
//
// Every method takes an optional AbortSignal so a request can be cancelled
// (TanStack Query passes one and aborts it when nothing needs the data any more),
// and every failure is an ApiError (errors.js).

/**
 * Read-only access to the Star Wars API. Results are validated records.
 * @typedef {object} SwapiClient
 * @property {(signal?: AbortSignal) => Promise<import('@/domain/types').Film[]>} getFilms
 *   All films (SWAPI returns the whole list in one response).
 * @property {<K extends import('@/domain/types').ResourceKind>(kind: K, id: string, signal?: AbortSignal) => Promise<import('@/domain/types').RecordsByKind[K]>} getResource
 *   One record by kind and id, typed by kind: getResource("people", "1") gives a Person.
 * @property {(url: string, signal?: AbortSignal) => Promise<import('@/domain/types').SwapiResource>} getByUrl
 *   One record by the absolute URL SWAPI uses to link records.
 * @property {<K extends import('@/domain/types').ResourceKind>(kind: K, signal?: AbortSignal) => Promise<import('@/domain/types').RecordsByKind[K][]>} getAll
 *   Every record of one kind in one response (SWAPI has no batch endpoint, but
 *   GET /people returns all 82 people unpaginated). Each record is validated on
 *   its own; one that fails is left out instead of failing the whole list.
 */

/** The method names every SwapiClient must provide (used by the contract test). */
export const SWAPI_CLIENT_METHODS = ['getFilms', 'getResource', 'getByUrl', 'getAll']
