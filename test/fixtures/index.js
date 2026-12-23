// Fixture lookup for tests: real SWAPI payloads captured once with curl and
// trimmed so every link points at another fixture. Files are named
// "<kind>-<id>.json"; films come from the single films.json list. Shared by
// FakeSwapiClient and the MSW handlers (e2e/support/mockApi.js reads the same
// JSON files from disk for Playwright).

import filmsJson from './films.json'

/**
 * All six films, as GET /films returns them. Typed as Film[], so the checker
 * also confirms the captured JSON has the shape the app expects.
 * @type {import('@/domain/types').Film[]}
 */
export const films = filmsJson

// Vite's import.meta.glob loads every matching file at build time; eager means
// the JSON is already parsed here, keyed by path ("./people-1.json").
const records = import.meta.glob('./*-*.json', { eager: true, import: 'default' })

/**
 * The fixture for one record, or undefined if we didn't capture it.
 * @template {import('@/domain/types').ResourceKind} K
 * @param {K} kind e.g. "people"
 * @param {string} id e.g. "1"
 * @returns {import('@/domain/types').RecordsByKind[K] | undefined} e.g. a Person for "people"
 */
export function fixture(kind, id) {
  const record =
    kind === 'films'
      ? films.find((f) => f.url.endsWith(`/films/${id}`))
      : records[`./${kind}-${id}.json`]
  // Cast: the file name gives the kind (people-1.json holds a person), which
  // the checker can't see; import.meta.glob types every file as unknown.
  return /** @type {import('@/domain/types').RecordsByKind[K] | undefined} */ (record)
}

/**
 * Every captured record of one kind, in id order, as GET /<kind> (e.g. /people)
 * returns the whole collection.
 * @template {import('@/domain/types').ResourceKind} K
 * @param {K} kind e.g. "people"
 * @returns {import('@/domain/types').RecordsByKind[K][]}
 */
export function collection(kind) {
  if (kind === 'films') return /** @type {import('@/domain/types').RecordsByKind[K][]} */ (films)
  const ids = Object.keys(records)
    .map((path) => path.match(new RegExp(`^\\./${kind}-(\\d+)\\.json$`))?.[1])
    .filter(Boolean)
    .sort((a, b) => Number(a) - Number(b))
  return ids.map((id) => fixture(kind, id))
}
