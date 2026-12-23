// Runtime schemas for every SWAPI response (validated with zod).
//
// Layer: domain (no React). The HTTP client (api/httpSwapiClient.js) runs every
// response through these schemas; types.js derives the JSDoc record types from
// them. Depends only on zod.
//
// The API is outside our control, so its responses are checked before the app
// uses them: a record that doesn't match (missing field, wrong type, a link
// that isn't an https URL) is rejected as a parse error instead of breaking a
// page later. Think of it as model validation on data coming *in* from a third
// party, the way a C# API would validate a request body. Because types.js is
// derived from these schemas, the types and the validation can never drift apart.
//
// zod objects strip unknown keys by default, so extra fields SWAPI might add
// later are dropped rather than passed through.
import { z } from 'zod'

// zod 4 can compile schemas with `new Function` for speed; that needs
// 'unsafe-eval', which our Content-Security-Policy (vite.config.js) forbids. Use the plain path.
z.config({ jitless: true })

/**
 * A link to another SWAPI record. Only https URLs are accepted, which also
 * rules out "javascript:" or "data:" links ever reaching an href. The host is
 * checked later, by the HTTP client's allowlist, before a link is followed.
 */
const link = z.url({ protocol: /^https$/ })
const links = z.array(link)

/** Fields every SWAPI record shares. Each kind below extends it (like a base class). */
const resource = z.object({
  url: link,
  created: z.string(),
  edited: z.string(),
})

const film = resource.extend({
  title: z.string(),
  episode_id: z.number().int(),
  opening_crawl: z.string(),
  director: z.string(),
  producer: z.string(),
  release_date: z.string(),
  characters: links,
  planets: links,
  starships: links,
  vehicles: links,
  species: links,
})

const person = resource.extend({
  name: z.string(),
  height: z.string(),
  mass: z.string(),
  hair_color: z.string(),
  skin_color: z.string(),
  eye_color: z.string(),
  birth_year: z.string(),
  gender: z.string(),
  homeworld: link,
  films: links,
  species: links,
  vehicles: links,
  starships: links,
})

const planet = resource.extend({
  name: z.string(),
  rotation_period: z.string(),
  orbital_period: z.string(),
  diameter: z.string(),
  climate: z.string(),
  gravity: z.string(),
  terrain: z.string(),
  surface_water: z.string(),
  population: z.string(),
  residents: links,
  films: links,
})

/** Starships and vehicles share most fields. */
const craft = resource.extend({
  name: z.string(),
  model: z.string(),
  manufacturer: z.string(),
  cost_in_credits: z.string(),
  length: z.string(),
  max_atmosphering_speed: z.string(),
  crew: z.string(),
  passengers: z.string(),
  cargo_capacity: z.string(),
  consumables: z.string(),
  pilots: links,
  films: links,
})

const starship = craft.extend({
  hyperdrive_rating: z.string(),
  MGLT: z.string(),
  starship_class: z.string(),
})

const vehicle = craft.extend({
  vehicle_class: z.string(),
})

const species = resource.extend({
  name: z.string(),
  classification: z.string(),
  designation: z.string(),
  average_height: z.string(),
  skin_colors: z.string(),
  hair_colors: z.string(),
  eye_colors: z.string(),
  average_lifespan: z.string(),
  homeworld: link.nullable(), // droids have no homeworld
  language: z.string(),
  people: links,
  films: links,
})

/**
 * One schema per SWAPI kind, looked up by ResourceKind: schemas[kind].safeParse(body).
 * safeParse returns { success, data | error } instead of throwing.
 */
export const schemas = {
  films: film,
  people: person,
  planets: planet,
  starships: starship,
  vehicles: vehicle,
  species,
}

/** GET /films returns a plain array of films (not a paged { results } object). */
export const filmListSchema = z.array(film)

/**
 * A whole collection (GET /people, /planets...), checked one record at a time:
 * the body must be an array, but a record that doesn't match its schema is left
 * out rather than failing the list. That keeps the per-record tolerance the app
 * had when every related record was its own request: the page then asks for
 * the missing record on its own, and only that request reports the error.
 * @template {z.ZodType} T
 * @param {T} record the schema for one record
 */
const tolerantList = (record) =>
  z.array(z.unknown()).transform((items) =>
    items.flatMap((item) => {
      const parsed = record.safeParse(item)
      return parsed.success ? [/** @type {z.infer<T>} */ (parsed.data)] : []
    }),
  )

/** One collection schema per kind, looked up like `schemas`: collectionSchemas[kind]. */
export const collectionSchemas = {
  films: tolerantList(film),
  people: tolerantList(person),
  planets: tolerantList(planet),
  starships: tolerantList(starship),
  vehicles: tolerantList(vehicle),
  species: tolerantList(species),
}
