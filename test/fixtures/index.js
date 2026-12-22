// Fixture lookup for tests: real SWAPI payloads captured once with curl and
// trimmed so every link points at another fixture. Files are named
// "<kind>-<id>.json"; films come from the single films.json list. Shared by
// FakeSwapiClient and the MSW handlers (e2e/support/mockApi.js reads the same
// JSON files from disk for Playwright).

import filmsJson from './films.json'

/** All six films, as GET /films returns them. */
export const films = filmsJson

// Vite's import.meta.glob loads every matching file at build time; eager means
// the JSON is already parsed here, keyed by path ("./people-1.json").
const records = import.meta.glob('./*-*.json', { eager: true, import: 'default' })

/**
 * The fixture for one record, or undefined if we didn't capture it.
 * @param {string} kind e.g. "people"
 * @param {string} id e.g. "1"
 * @returns {object | undefined}
 */
export function fixture(kind, id) {
  if (kind === 'films') return films.find((f) => f.url.endsWith(`/films/${id}`))
  return records[`./${kind}-${id}.json`]
}
