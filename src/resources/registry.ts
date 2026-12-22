// The resource registry: one description per SWAPI kind — its labels, icon,
// route, which facts to show and which other records it links to.
//
// Generic pages and lists render from these descriptions (open/closed
// principle): supporting another kind, or showing another field, means editing
// an entry here, never the pages themselves.
import { Car, Clapperboard, Dna, Globe2, Rocket, UserRound, type LucideIcon } from 'lucide-react'
import { formatDate, formatList, formatNumber, formatValue, toRoman } from '@/domain/format'
import type { ResourceKind, ResourceMap, Starship, Vehicle } from '@/domain/types'

/** A labelled fact about a record; `value` returns display-ready text. */
export interface FieldDef<T> {
  label: string
  value: (record: T) => string
}

/** Links from a record to other records (e.g. a film's characters). */
export interface RelationDef<T> {
  label: string
  kind: ResourceKind
  urls: (record: T) => string[]
}

export interface ResourceDefinition<K extends ResourceKind> {
  kind: K
  singular: string
  plural: string
  icon: LucideIcon
  /** In-app route for a record, e.g. "/people/1". */
  path: (id: string) => string
  /** Display name: a film's title, every other record's name. */
  nameOf: (record: ResourceMap[K]) => string
  fields: FieldDef<ResourceMap[K]>[]
  relations: RelationDef<ResourceMap[K]>[]
}

/** Starships and vehicles share most fields; this builds the common ones. */
function craftFields<T extends Starship | Vehicle>(classOf: (c: T) => string): FieldDef<T>[] {
  return [
    { label: 'Model', value: (c) => formatValue(c.model) },
    { label: 'Manufacturer', value: (c) => formatValue(c.manufacturer) },
    { label: 'Class', value: (c) => formatValue(classOf(c)) },
    { label: 'Cost', value: (c) => formatNumber(c.cost_in_credits, 'credits') },
    { label: 'Length', value: (c) => formatNumber(c.length, 'm') },
    { label: 'Crew', value: (c) => formatNumber(c.crew) },
    { label: 'Passengers', value: (c) => formatNumber(c.passengers) },
    { label: 'Max speed', value: (c) => formatNumber(c.max_atmosphering_speed, 'km/h') },
    { label: 'Cargo capacity', value: (c) => formatNumber(c.cargo_capacity, 'kg') },
    { label: 'Consumables', value: (c) => formatValue(c.consumables) },
  ]
}

/** A nullable single link (e.g. a homeworld) as a list of zero or one URL. */
const one = (url: string | null | undefined) => (url ? [url] : [])

/** Title-case the first letter ("male" -> "Male"), leaving placeholders to formatValue. */
const capitalize = (raw: string) => {
  const text = formatValue(raw)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const registry: { [K in ResourceKind]: ResourceDefinition<K> } = {
  films: {
    kind: 'films',
    singular: 'Film',
    plural: 'Films',
    icon: Clapperboard,
    path: (id) => `/films/${id}`,
    nameOf: (f) => f.title,
    fields: [
      { label: 'Episode', value: (f) => toRoman(f.episode_id) },
      { label: 'Director', value: (f) => formatValue(f.director) },
      { label: 'Producers', value: (f) => formatList(f.producer.split(/,\s*/).filter(Boolean)) },
      { label: 'Released', value: (f) => formatDate(f.release_date) },
    ],
    relations: [
      { label: 'Characters', kind: 'people', urls: (f) => f.characters },
      { label: 'Planets', kind: 'planets', urls: (f) => f.planets },
      { label: 'Starships', kind: 'starships', urls: (f) => f.starships },
      { label: 'Vehicles', kind: 'vehicles', urls: (f) => f.vehicles },
      { label: 'Species', kind: 'species', urls: (f) => f.species },
    ],
  },

  people: {
    kind: 'people',
    singular: 'Character',
    plural: 'Characters',
    icon: UserRound,
    path: (id) => `/people/${id}`,
    nameOf: (p) => p.name,
    fields: [
      { label: 'Born', value: (p) => formatValue(p.birth_year) },
      { label: 'Gender', value: (p) => capitalize(p.gender) },
      { label: 'Height', value: (p) => formatNumber(p.height, 'cm') },
      { label: 'Mass', value: (p) => formatNumber(p.mass, 'kg') },
      { label: 'Hair', value: (p) => capitalize(p.hair_color) },
      { label: 'Eyes', value: (p) => capitalize(p.eye_color) },
      { label: 'Skin', value: (p) => capitalize(p.skin_color) },
    ],
    relations: [
      { label: 'Homeworld', kind: 'planets', urls: (p) => one(p.homeworld) },
      { label: 'Species', kind: 'species', urls: (p) => p.species },
      { label: 'Films', kind: 'films', urls: (p) => p.films },
      { label: 'Starships', kind: 'starships', urls: (p) => p.starships },
      { label: 'Vehicles', kind: 'vehicles', urls: (p) => p.vehicles },
    ],
  },

  planets: {
    kind: 'planets',
    singular: 'Planet',
    plural: 'Planets',
    icon: Globe2,
    path: (id) => `/planets/${id}`,
    nameOf: (p) => p.name,
    fields: [
      { label: 'Climate', value: (p) => capitalize(p.climate) },
      { label: 'Terrain', value: (p) => capitalize(p.terrain) },
      { label: 'Population', value: (p) => formatNumber(p.population) },
      { label: 'Diameter', value: (p) => formatNumber(p.diameter, 'km') },
      { label: 'Gravity', value: (p) => formatValue(p.gravity) },
      { label: 'Surface water', value: (p) => formatNumber(p.surface_water, '%') },
      { label: 'Orbital period', value: (p) => formatNumber(p.orbital_period, 'days') },
      { label: 'Rotation period', value: (p) => formatNumber(p.rotation_period, 'hours') },
    ],
    relations: [
      { label: 'Residents', kind: 'people', urls: (p) => p.residents },
      { label: 'Films', kind: 'films', urls: (p) => p.films },
    ],
  },

  starships: {
    kind: 'starships',
    singular: 'Starship',
    plural: 'Starships',
    icon: Rocket,
    path: (id) => `/starships/${id}`,
    nameOf: (s) => s.name,
    fields: [
      ...craftFields<Starship>((s) => s.starship_class),
      { label: 'Hyperdrive rating', value: (s) => formatValue(s.hyperdrive_rating) },
      { label: 'MGLT', value: (s) => formatNumber(s.MGLT) },
    ],
    relations: [
      { label: 'Pilots', kind: 'people', urls: (s) => s.pilots },
      { label: 'Films', kind: 'films', urls: (s) => s.films },
    ],
  },

  vehicles: {
    kind: 'vehicles',
    singular: 'Vehicle',
    plural: 'Vehicles',
    icon: Car,
    path: (id) => `/vehicles/${id}`,
    nameOf: (v) => v.name,
    fields: craftFields<Vehicle>((v) => v.vehicle_class),
    relations: [
      { label: 'Pilots', kind: 'people', urls: (v) => v.pilots },
      { label: 'Films', kind: 'films', urls: (v) => v.films },
    ],
  },

  species: {
    kind: 'species',
    singular: 'Species',
    plural: 'Species',
    icon: Dna,
    path: (id) => `/species/${id}`,
    nameOf: (s) => s.name,
    fields: [
      { label: 'Classification', value: (s) => capitalize(s.classification) },
      { label: 'Designation', value: (s) => capitalize(s.designation) },
      { label: 'Language', value: (s) => formatValue(s.language) },
      { label: 'Average height', value: (s) => formatNumber(s.average_height, 'cm') },
      { label: 'Average lifespan', value: (s) => formatNumber(s.average_lifespan, 'years') },
      { label: 'Skin colors', value: (s) => capitalize(s.skin_colors) },
      { label: 'Hair colors', value: (s) => capitalize(s.hair_colors) },
      { label: 'Eye colors', value: (s) => capitalize(s.eye_colors) },
    ],
    relations: [
      { label: 'Homeworld', kind: 'planets', urls: (s) => one(s.homeworld) },
      { label: 'People', kind: 'people', urls: (s) => s.people },
      { label: 'Films', kind: 'films', urls: (s) => s.films },
    ],
  },
}

/** The definition for one kind, fully typed for that kind's records. */
export function getDefinition<K extends ResourceKind>(kind: K): ResourceDefinition<K> {
  return registry[kind]
}
