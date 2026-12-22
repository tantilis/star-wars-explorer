// The resource registry: one description per SWAPI kind: its labels, icon,
// route, which facts to show and which other records it links to.
//
// Layer: resources. Read by the generic pages (ResourceDetailPage,
// FilmDetailPage) and components (RelatedList, ResourceLink, FilmCard,
// CharacterSheet) through getDefinition(). Depends on the domain formatters and
// the lucide-react icon components; no React state, no data fetching.
//
// Generic pages and lists render from these descriptions (open/closed
// principle): supporting another kind, or showing another field, means editing
// an entry here, never the pages themselves. Similar to a metadata-driven grid
// in .NET where column definitions are data rather than markup.
import { Car, Clapperboard, Dna, Globe2, Rocket, UserRound } from 'lucide-react'
import { EMPTY, formatDate, formatList, formatNumber, formatValue, toRoman } from '@/domain/format'

/**
 * A labelled fact about a record; `value` returns display-ready text
 * (already formatted, never "NaN" or empty).
 * @typedef {object} FieldDef
 * @property {string} label
 * @property {(record: any) => string} value
 */

/**
 * Links from a record to other records (e.g. a film's characters).
 * @typedef {object} RelationDef
 * @property {string} label
 * @property {import('@/domain/types').ResourceKind} kind the kind of the linked records
 * @property {(record: any) => string[]} urls the linked records' SWAPI URLs
 */

/**
 * Everything the generic pages need to know about one kind of record.
 * The last describe block in registry.test.js checks every entry has this shape.
 * Records are typed `any` here because each entry's functions receive that
 * entry's own record type (Film, Person, ...).
 * @typedef {object} ResourceDefinition
 * @property {import('@/domain/types').ResourceKind} kind
 * @property {string} singular e.g. "Character"
 * @property {string} plural e.g. "Characters"
 * @property {import('lucide-react').LucideIcon} icon
 * @property {(id: string) => string} path in-app route for a record, e.g. "/people/1"
 * @property {(record: any) => string} nameOf display name: a film's title, every other record's name
 * @property {FieldDef[]} fields
 * @property {RelationDef[]} relations
 */

/**
 * Starships and vehicles share most fields; this builds the common ones.
 * @param {(craft: any) => string} classOf reads the class field (starship_class or vehicle_class)
 * @returns {FieldDef[]}
 */
function craftFields(classOf) {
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

/**
 * A nullable single link (e.g. a homeworld) as a list of zero or one URL, so
 * every relation has the same shape: a list of URLs.
 */
const one = (url) => (url ? [url] : [])

/** Title-case the first letter ("male" -> "Male"), leaving placeholders to formatValue. */
const capitalize = (raw) => {
  const text = formatValue(raw)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * One definition per kind, keyed by ResourceKind. `fields` are shown in the
 * listed order; a film's first relation is the tab its page opens on.
 * @type {Record<import('@/domain/types').ResourceKind, ResourceDefinition>}
 */
export const registry = {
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
      {
        label: 'Producers',
        value: (f) => {
          // SWAPI sends producers as one comma-separated string.
          const names = f.producer.split(/,\s*/).filter(Boolean)
          return names.length ? formatList(names.map(formatValue)) : EMPTY
        },
      },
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
      // The shared craft fields, then the starship-only ones.
      ...craftFields((s) => s.starship_class),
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
    fields: craftFields((v) => v.vehicle_class),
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

/**
 * The definition for one kind. Callers validate the kind first (e.g. with
 * isResourceKind for a route param); an unknown kind returns undefined.
 * @param {import('@/domain/types').ResourceKind} kind
 * @returns {ResourceDefinition}
 */
export function getDefinition(kind) {
  return registry[kind]
}
