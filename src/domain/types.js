// Domain types for the Star Wars API (https://swapi.info/api).
//
// The record shapes are defined once, as zod schemas in schemas.js, which are
// checked at runtime. The JSDoc types below are derived from those schemas
// (editor help only), so documentation and validation can't drift apart.
// Field names are kept exactly as SWAPI sends them (snake_case). SWAPI sends
// every value as a string — including numbers ("172") and placeholders
// ("unknown", "n/a") — and links to other records by absolute URL.

/**
 * The six SWAPI collections this app knows about.
 * @typedef {'films' | 'people' | 'planets' | 'starships' | 'vehicles' | 'species'} ResourceKind
 */

/** Every kind, in the order the UI lists them. @type {readonly ResourceKind[]} */
export const RESOURCE_KINDS = ['films', 'people', 'planets', 'starships', 'vehicles', 'species']

/** @typedef {typeof import('./schemas.js').schemas} Schemas */
/** @typedef {import('zod').infer<Schemas['films']>} Film */
/** @typedef {import('zod').infer<Schemas['people']>} Person */
/** @typedef {import('zod').infer<Schemas['planets']>} Planet */
/** @typedef {import('zod').infer<Schemas['starships']>} Starship */
/** @typedef {import('zod').infer<Schemas['vehicles']>} Vehicle */
/** @typedef {import('zod').infer<Schemas['species']>} Species */

/**
 * Any SWAPI record. Every one has url, created and edited, so any record can
 * be passed wherever "a resource" is expected (Liskov substitution).
 * @typedef {Film | Person | Planet | Starship | Vehicle | Species} SwapiResource
 */
