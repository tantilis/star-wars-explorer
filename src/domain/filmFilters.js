// The films page's search form: validation rules (zod), the URL query string
// format, and applying the filters to the list.
//
// Layer: domain (pure functions, no React). The schema is used by
// components/FilmSearchForm.jsx (through react-hook-form); the URL helpers and
// applyFilmFilters by pages/FilmsPage.jsx. Depends on zod and films.js.
//
// The filters live in the URL query string, not in component state, so a
// filtered list can be bookmarked or shared, and Back/Forward step through
// earlier searches.
import { z } from 'zod'
import { filterFilms, sortFilms } from './films'

/** The first Star Wars film was released in 1977. */
export const FIRST_RELEASE_YEAR = 1977
/** Longest search text the form accepts. */
export const MAX_QUERY_LENGTH = 100

/**
 * Form values. Years stay strings (as typed); empty means "no limit".
 * @typedef {object} FilmFilters
 * @property {string} q search text (title, director or producer)
 * @property {string} from earliest release year, or ''
 * @property {string} to latest release year, or ''
 * @property {import('./films').FilmSort} sort
 */

/**
 * The form's starting values: no search, no year limits, story order.
 * Values equal to these are left out of the URL.
 * @type {FilmFilters}
 */
export const defaultFilmFilters = { q: '', from: '', to: '', sort: 'episode' }

/**
 * Validation rules for the search form. The latest allowed year is passed in
 * (not read from the clock here) so the rules are deterministic in tests.
 * @param {number} currentYear latest year a user may enter
 * @returns a zod object schema; .parse() also trims the text fields
 */
export function createFilmFiltersSchema(currentYear) {
  const yearMessage = `Enter a year from ${FIRST_RELEASE_YEAR} to ${currentYear}.`
  // A year field: empty (no limit) or exactly four digits within the allowed range.
  const year = z
    .string()
    .trim()
    .refine(
      (v) =>
        v === '' ||
        (/^\d{4}$/.test(v) && Number(v) >= FIRST_RELEASE_YEAR && Number(v) <= currentYear),
      yearMessage,
    )

  // A rule per field, then one object-level rule that compares the two years
  // (zod's version of a class-level validator in C#).
  return (
    z
      .object({
        q: z.string().trim().max(MAX_QUERY_LENGTH, `Use ${MAX_QUERY_LENGTH} characters or fewer.`),
        from: year,
        to: year,
        sort: z.enum(['episode', 'release']),
      })
      // Compared only when both are four-digit years: an empty year means "no
      // limit", and a malformed one already has its own error on its own field.
      .refine(
        (f) => !/^\d{4}$/.test(f.from) || !/^\d{4}$/.test(f.to) || Number(f.from) <= Number(f.to),
        {
          // Attach the error to the "to" field so the form shows it under that input.
          path: ['to'],
          message: 'The end year must be the same as or after the start year.',
        },
      )
  )
}

/**
 * Filters as a shareable query string ("?q=hope&from=1977"); defaults are left
 * out, so the unfiltered page has a clean URL.
 * @param {FilmFilters} filters
 * @returns {URLSearchParams}
 */
export function filtersToSearchParams(filters) {
  const params = new URLSearchParams()
  for (const key of ['q', 'from', 'to', 'sort']) {
    if (filters[key] !== defaultFilmFilters[key]) params.set(key, filters[key])
  }
  return params
}

/**
 * Filters from the URL. The URL can be edited by hand, so each value is checked
 * on its own and anything invalid falls back to its default instead of failing.
 * @param {URLSearchParams} params
 * @param {number} currentYear latest valid year
 * @returns {FilmFilters} always a valid set of filters
 */
export function filtersFromSearchParams(params, currentYear) {
  const schema = createFilmFiltersSchema(currentYear)
  const candidate = { ...defaultFilmFilters }
  // Validate each param alongside the defaults for the others, so one bad
  // value (e.g. from=abc) doesn't throw away the good ones.
  for (const key of ['q', 'from', 'to', 'sort']) {
    const value = params.get(key)
    if (value === null) continue
    const trial = { ...defaultFilmFilters, [key]: value }
    const parsed = schema.safeParse(trial)
    if (parsed.success) Object.assign(candidate, { [key]: parsed.data[key] })
  }
  // A reversed range (from > to) is dropped entirely.
  return schema.safeParse(candidate).success ? candidate : { ...candidate, from: '', to: '' }
}

/**
 * Text search, then release-year range, then sort.
 * @param {import('./types').Film[]} films
 * @param {FilmFilters} filters already validated
 * @returns {import('./types').Film[]} a new array; the input is not changed
 */
export function applyFilmFilters(films, filters) {
  // An empty year means "no limit" on that side.
  const from = filters.from ? Number(filters.from) : -Infinity
  const to = filters.to ? Number(filters.to) : Infinity
  const inRange = filterFilms(films, filters.q).filter((film) => {
    const year = Number(film.release_date.slice(0, 4)) // "1977-05-25" -> 1977
    return year >= from && year <= to
  })
  return sortFilms(inRange, filters.sort)
}
