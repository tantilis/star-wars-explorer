// SwapiClient over HTTP: fetch + timeout + typed errors + response validation.
//
// Layer: api. The production implementation of the SwapiClient contract,
// created once in app/AppProviders.jsx and handed to the hooks through
// SwapiClientContext. Depends on config.js (base URL, timeout), the domain's
// ids and zod schemas, and errors.js. Nothing else in the app calls fetch for
// SWAPI data; swapping this for another implementation needs no other change
// (open/closed, dependency inversion).
//
// Security controls live here, in the one place that talks to the network:
// - HTTPS only, and only to the configured API (an allowlist of kind + numeric id);
// - no cookies or referrer are sent with requests;
// - every response is validated against a zod schema before the app sees it.

import { config } from '@/config'
import { idFromUrl, isResourceKind, kindFromUrl } from '@/domain/ids'
import { filmListSchema, schemas } from '@/domain/schemas'
import { ApiError } from './errors'

/** SWAPI ids are positive whole numbers; anything else never reaches the network. */
const NUMERIC_ID = /^[1-9]\d*$/

/**
 * Create a SwapiClient that reads from the live API over HTTPS.
 * Throws immediately if the base URL is not https. Each request rejects with
 * an ApiError on failure, or with the caller's own AbortError if the caller
 * cancelled it.
 * @param {object} [options]
 * @param {string} [options.baseUrl] defaults to config.apiBaseUrl; must be https
 * @param {number} [options.timeoutMs] defaults to config.requestTimeoutMs
 * @param {typeof fetch} [options.fetchFn] injectable for tests; defaults to the global fetch
 * @returns {import('./SwapiClient').SwapiClient}
 */
export function createHttpSwapiClient({
  baseUrl = config.apiBaseUrl,
  timeoutMs = config.requestTimeoutMs,
  // Look up the global fetch at call time rather than capturing it now, so a
  // test that patches fetch (MSW) after this module loads is still used.
  fetchFn = (...args) => fetch(...args),
} = {}) {
  // Refuse to build a client that would send requests in clear text.
  if (!baseUrl.startsWith('https://')) {
    throw new Error(`The Star Wars API must be reached over https, got "${baseUrl}"`)
  }

  /** GET a URL, check its JSON against a schema, and translate every failure into an ApiError. */
  async function getJson(url, schema, signal) {
    // Abort on whichever comes first: our timeout or the caller (e.g. TanStack
    // Query cancelling a query the user navigated away from).
    const timeout = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

    // 1. Send the request. fetch only rejects when there is no answer at all.
    let response
    try {
      response = await fetchFn(url, {
        signal: combined,
        headers: { Accept: 'application/json' },
        credentials: 'omit', // never send cookies to a third-party API
        referrerPolicy: 'no-referrer', // don't leak which page the user is on
      })
    } catch (cause) {
      // Work out which of the three reasons it was.
      if (signal?.aborted) throw cause // the caller cancelled: not an error to report
      if (timeout.aborted) throw new ApiError('timeout', url, undefined, { cause })
      throw new ApiError('network', url, undefined, { cause })
    }

    // 2. Any status outside 200-299 (SWAPI answers unknown records with a 404 page).
    if (!response.ok) throw new ApiError('http', url, response.status)

    // 3. Read the body as JSON; a malformed body is a parse error, not a crash.
    let body
    try {
      body = await response.json()
    } catch (cause) {
      if (signal?.aborted) throw cause
      throw new ApiError('parse', url, response.status, { cause })
    }

    // 4. Check the shape with zod. Only data that passed reaches the app (and the cache).
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new ApiError('parse', url, response.status, { cause: parsed.error })
    return parsed.data
  }

  /** Fetch one record, after checking the kind and id against the allowlist. */
  function getRecord(kind, id, signal) {
    const url = `${baseUrl}/${kind}/${encodeURIComponent(id)}`
    // Ids come from the address bar and from links, so "../films" or
    // "1 OR 1=1" must never be sent. Refusals look like a 404 to the UI and
    // are not retried.
    if (!isResourceKind(kind) || !NUMERIC_ID.test(id)) {
      return Promise.reject(new ApiError('http', url, 404))
    }
    return getJson(url, schemas[kind], signal)
  }

  // The SwapiClient object: plain closures over the options above, no class needed.
  return {
    getFilms: (signal) => getJson(`${baseUrl}/films`, filmListSchema, signal),

    getResource: getRecord,

    getByUrl: (url, signal) => {
      // Only follow links of the exact form "<baseUrl>/<kind>/<id>", so a bad
      // or hostile link can never make the app request another host or path.
      const kind = kindFromUrl(url)
      const id = idFromUrl(url)
      if (!kind || url.replace(/\/$/, '') !== `${baseUrl}/${kind}/${id}`) {
        return Promise.reject(new ApiError('http', url, 404))
      }
      return getRecord(kind, id, signal)
    },
  }
}
