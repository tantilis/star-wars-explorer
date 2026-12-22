// SwapiClient over HTTP: fetch + timeout + typed errors.
import { config } from '@/config'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import type { Film, ResourceKind, ResourceMap } from '@/domain/types'
import { ApiError } from './errors'
import type { SwapiClient } from './SwapiClient'

export interface HttpSwapiClientOptions {
  baseUrl?: string
  timeoutMs?: number
  /** Injectable for tests; defaults to the global fetch. */
  fetchFn?: typeof fetch
}

export function createHttpSwapiClient({
  baseUrl = config.apiBaseUrl,
  timeoutMs = config.requestTimeoutMs,
  fetchFn = (...args) => fetch(...args),
}: HttpSwapiClientOptions = {}): SwapiClient {
  /** GET a URL and parse JSON, translating every failure into an ApiError. */
  async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
    // Abort on whichever comes first: our timeout or the caller (e.g. TanStack
    // Query cancelling a query the user navigated away from).
    const timeout = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

    let response: Response
    try {
      response = await fetchFn(url, { signal: combined, headers: { Accept: 'application/json' } })
    } catch (cause) {
      if (signal?.aborted) throw cause // the caller cancelled: not an error to report
      if (timeout.aborted) throw new ApiError('timeout', url, undefined, { cause })
      throw new ApiError('network', url, undefined, { cause })
    }

    if (!response.ok) throw new ApiError('http', url, response.status)

    try {
      return (await response.json()) as T
    } catch (cause) {
      if (signal?.aborted) throw cause
      throw new ApiError('parse', url, response.status, { cause })
    }
  }

  const resourceUrl = (kind: ResourceKind, id: string) =>
    `${baseUrl}/${kind}/${encodeURIComponent(id)}`

  return {
    getFilms: (signal) => getJson<Film[]>(`${baseUrl}/films`, signal),

    getResource: <K extends ResourceKind>(kind: K, id: string, signal?: AbortSignal) =>
      getJson<ResourceMap[K]>(resourceUrl(kind, id), signal),

    getByUrl: <K extends ResourceKind>(url: string, signal?: AbortSignal) => {
      // Only follow links into our own API, so a bad link can never make the
      // app request an arbitrary host. Anything else is treated as not found.
      const kind = kindFromUrl(url)
      if (!url.startsWith(`${baseUrl}/`) || !kind) {
        return Promise.reject(new ApiError('http', url, 404))
      }
      return getJson<ResourceMap[K]>(resourceUrl(kind, idFromUrl(url)), signal)
    },
  }
}
