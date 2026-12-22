// Domain types for the Star Wars API (https://swapi.info/api).
//
// The record types are inferred from the zod schemas in schemas.ts, so what
// TypeScript believes and what is validated at runtime are the same thing.
// Field names are kept exactly as SWAPI sends them (snake_case). SWAPI sends
// every value as a string — including numbers ("172") and placeholders
// ("unknown", "n/a") — and links to other records by absolute URL.
import type { z } from 'zod'
import type { schemas } from './schemas'

/** The six SWAPI collections this app knows about. */
export type ResourceKind = 'films' | 'people' | 'planets' | 'starships' | 'vehicles' | 'species'

/** Every kind, in the order the UI lists them. */
export const RESOURCE_KINDS: readonly ResourceKind[] = [
  'films',
  'people',
  'planets',
  'starships',
  'vehicles',
  'species',
]

/** A film, person, planet, starship, vehicle or species, keyed by its kind. */
export type ResourceMap = { [K in ResourceKind]: z.infer<(typeof schemas)[K]> }

export type Film = ResourceMap['films']
export type Person = ResourceMap['people']
export type Planet = ResourceMap['planets']
export type Starship = ResourceMap['starships']
export type Vehicle = ResourceMap['vehicles']
export type Species = ResourceMap['species']

/**
 * Fields every record shares (url, created, edited). Every concrete type has
 * them, so any record can be passed wherever "a resource" is expected
 * (Liskov substitution).
 */
export type SwapiResource = Pick<Film, 'url' | 'created' | 'edited'>
