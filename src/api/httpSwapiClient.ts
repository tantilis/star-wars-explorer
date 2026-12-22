// SwapiClient over HTTP: fetch + timeout + typed errors + response validation.
//
// Security controls live here, in the one place that talks to the network:
// - HTTPS only, and only to the configured API (an allowlist of kind + numeric id);
// - no cookies or referrer are sent with requests;
// - every response is validated against a zod schema before the app sees it.
import type { z } from 'zod'
import { config } from '@/config'
import { idFromUrl, isResourceKind, kindFromUrl } from '@/domain/ids'
import { filmListSchema, schemas } from '@/domain/schemas'
import type { ResourceKind, ResourceMap } from '@/domain/types'
import { ApiError } from './errors'
import type { SwapiClient } from './SwapiClient'

export interface HttpSwapiClientOptions {
  baseUrl?: string
  timeoutMs?: number
  /** Injectable for tests; defaults to the global fetch. */
  fetchFn?: typeof fetch
}

/** SWAPI ids are positive whole numbers; anything else never reaches the network. */
const NUMERIC_ID = /^[1-9]\d*$/

export function createHttpSwapiClient({
  baseUrl = config.apiBaseUrl,
  timeoutMs = config.requestTimeoutMs,
  fetchFn = (...args) => fetch(...args),
}: HttpSwapiClientOptions = {}): SwapiClient {
  if (!baseUrl.startsWith('https://')) {
    throw new Error(`The Star Wars API must be reached over https, got "${baseUrl}"`)
  }

  /** GET a URL, check its JSON against a schema, and translate every failure into an ApiError. */
  async function getJson<S extends z.ZodType>(
    url: string,
    schema: S,
    signal?: AbortSignal,
  ): Promise<z.infer<S>> {
    // Abort on whichever comes first: our timeout or the caller (e.g. TanStack
    // Query cancelling a query the user navigated away from).
    const timeout = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

    let response: Response
    try {
      response = await fetchFn(url, {
        signal: combined,
        headers: { Accept: 'application/json' },
        credentials: 'omit', // never send cookies to a third-party API
        referrerPolicy: 'no-referrer', // don't leak which page the user is on
      })
    } catch (cause) {
      if (signal?.aborted) throw cause // the caller cancelled: not an error to report
      if (timeout.aborted) throw new ApiError('timeout', url, undefined, { cause })
      throw new ApiError('network', url, undefined, { cause })
    }

    if (!response.ok) throw new ApiError('http', url, response.status)

    let body: unknown
    try {
      body = await response.json()
    } catch (cause) {
      if (signal?.aborted) throw cause
      throw new ApiError('parse', url, response.status, { cause })
    }

    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new ApiError('parse', url, response.status, { cause: parsed.error })
    return parsed.data
  }

  /** Fetch one record, after checking the kind and id against the allowlist. */
  function getRecord<K extends ResourceKind>(
    kind: K,
    id: string,
    signal?: AbortSignal,
  ): Promise<ResourceMap[K]> {
    const url = `${baseUrl}/${kind}/${encodeURIComponent(id)}`
    if (!isResourceKind(kind) || !NUMERIC_ID.test(id)) {
      return Promise.reject(new ApiError('http', url, 404))
    }
    return getJson(url, schemas[kind], signal) as Promise<ResourceMap[K]>
  }

  return {
    getFilms: (signal) => getJson(`${baseUrl}/films`, filmListSchema, signal),

    getResource: getRecord,

    getByUrl: <K extends ResourceKind>(url: string, signal?: AbortSignal) => {
      // Only follow links of the exact form "<baseUrl>/<kind>/<id>", so a bad
      // or hostile link can never make the app request another host or path.
      const kind = kindFromUrl(url)
      const id = idFromUrl(url)
      if (!kind || url.replace(/\/$/, '') !== `${baseUrl}/${kind}/${id}`) {
        return Promise.reject(new ApiError('http', url, 404))
      }
      return getRecord(kind as K, id, signal)
    },
  }
}
