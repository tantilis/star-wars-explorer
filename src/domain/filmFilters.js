// The films page's search form: validation rules (zod), the URL query string
// format, and applying the filters to the list. Pure functions only; the form
// UI lives in components/FilmSearchForm.jsx.
import { z } from 'zod'
import { filterFilms, sortFilms } from './films'

/** The first Star Wars film was released in 1977. */
export const FIRST_RELEASE_YEAR = 1977
export const MAX_QUERY_LENGTH = 100

/**
 * Form values. Years stay strings (as typed); empty means "no limit".
 * @typedef {object} FilmFilters
 * @property {string} q search text (title, director or producer)
 * @property {string} from earliest release year, or ''
 * @property {string} to latest release year, or ''
 * @property {import('./films').FilmSort} sort
 */

/** @type {FilmFilters} */
export const defaultFilmFilters = { q: '', from: '', to: '', sort: 'episode' }

/**
 * Validation rules for the search form. The latest allowed year is passed in
 * (not read from the clock here) so the rules are deterministic in tests.
 */
export function createFilmFiltersSchema(currentYear) {
  const yearMessage = `Enter a year from ${FIRST_RELEASE_YEAR} to ${currentYear}.`
  const year = z
    .string()
    .trim()
    .refine(
      (v) =>
        v === '' ||
        (/^\d{4}$/.test(v) && Number(v) >= FIRST_RELEASE_YEAR && Number(v) <= currentYear),
      yearMessage,
    )

  return z
    .object({
      q: z.string().trim().max(MAX_QUERY_LENGTH, `Use ${MAX_QUERY_LENGTH} characters or fewer.`),
      from: year,
      to: year,
      sort: z.enum(['episode', 'release']),
    })
    .refine((f) => f.from === '' || f.to === '' || Number(f.from) <= Number(f.to), {
      path: ['to'],
      message: 'The end year must be the same as or after the start year.',
    })
}

/** Filters as a shareable query string ("?q=hope&from=1977"); defaults are left out. */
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
 */
export function filtersFromSearchParams(params, currentYear) {
  const schema = createFilmFiltersSchema(currentYear)
  const candidate = { ...defaultFilmFilters }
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

/** Text search, then release-year range, then sort. */
export function applyFilmFilters(films, filters) {
  const from = filters.from ? Number(filters.from) : -Infinity
  const to = filters.to ? Number(filters.to) : Infinity
  const inRange = filterFilms(films, filters.q).filter((film) => {
    const year = Number(film.release_date.slice(0, 4))
    return year >= from && year <= to
  })
  return sortFilms(inRange, filters.sort)
}
