// Fixture lookup for tests: real SWAPI payloads captured once with curl and
// trimmed so every link points at another fixture. Files are named
// "<kind>-<id>.json"; films come from the single films.json list.
import type { Film, ResourceKind } from '@/domain/types'
import filmsJson from './films.json'

export const films = filmsJson as Film[]

const records = import.meta.glob<unknown>('./*-*.json', { eager: true, import: 'default' })

/** The fixture for one record, or undefined if we didn't capture it. */
export function fixture(kind: ResourceKind, id: string): unknown {
  if (kind === 'films') return films.find((f) => f.url.endsWith(`/films/${id}`))
  return records[`./${kind}-${id}.json`]
}
