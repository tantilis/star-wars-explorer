// The contract the rest of the app depends on (dependency inversion): hooks and
// pages ask a SwapiClient for data and never call fetch themselves. The real
// implementation is createHttpSwapiClient; tests can pass any object that
// satisfies this interface.
import type { Film, ResourceKind, ResourceMap } from '@/domain/types'

export interface SwapiClient {
  /** All films (SWAPI returns the whole list in one response). */
  getFilms(signal?: AbortSignal): Promise<Film[]>
  /** One record by kind and id, e.g. getResource("people", "1"). */
  getResource<K extends ResourceKind>(
    kind: K,
    id: string,
    signal?: AbortSignal,
  ): Promise<ResourceMap[K]>
  /** One record by the absolute URL SWAPI uses to link records. */
  getByUrl<K extends ResourceKind>(url: string, signal?: AbortSignal): Promise<ResourceMap[K]>
}
