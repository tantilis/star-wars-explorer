// Domain types for the Star Wars API (https://swapi.info/api).
//
// Field names are kept exactly as SWAPI sends them (snake_case), so a record
// can be used as-is without a mapping layer. SWAPI sends every value as a
// string — including numbers ("172") and placeholders ("unknown", "n/a") —
// and links to other records by absolute URL.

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

/**
 * Fields every SWAPI record shares. Each concrete type extends this, so any
 * record can be passed wherever "a resource" is expected (Liskov substitution).
 */
export interface SwapiResource {
  /** Absolute URL of the record; also its identity (kind + id). */
  url: string
  created: string
  edited: string
}

export interface Film extends SwapiResource {
  title: string
  episode_id: number
  opening_crawl: string
  director: string
  producer: string
  release_date: string
  characters: string[]
  planets: string[]
  starships: string[]
  vehicles: string[]
  species: string[]
}

export interface Person extends SwapiResource {
  name: string
  height: string
  mass: string
  hair_color: string
  skin_color: string
  eye_color: string
  birth_year: string
  gender: string
  homeworld: string
  films: string[]
  species: string[]
  vehicles: string[]
  starships: string[]
}

export interface Planet extends SwapiResource {
  name: string
  rotation_period: string
  orbital_period: string
  diameter: string
  climate: string
  gravity: string
  terrain: string
  surface_water: string
  population: string
  residents: string[]
  films: string[]
}

/** Fields shared by starships and vehicles (both are "craft"). */
interface Craft extends SwapiResource {
  name: string
  model: string
  manufacturer: string
  cost_in_credits: string
  length: string
  max_atmosphering_speed: string
  crew: string
  passengers: string
  cargo_capacity: string
  consumables: string
  pilots: string[]
  films: string[]
}

export interface Starship extends Craft {
  hyperdrive_rating: string
  MGLT: string
  starship_class: string
}

export interface Vehicle extends Craft {
  vehicle_class: string
}

export interface Species extends SwapiResource {
  name: string
  classification: string
  designation: string
  average_height: string
  skin_colors: string
  hair_colors: string
  eye_colors: string
  average_lifespan: string
  /** Some species (e.g. droids) have no homeworld. */
  homeworld: string | null
  language: string
  people: string[]
  films: string[]
}

/** Maps a kind to its record type, so generic code stays fully typed. */
export interface ResourceMap {
  films: Film
  people: Person
  planets: Planet
  starships: Starship
  vehicles: Vehicle
  species: Species
}
