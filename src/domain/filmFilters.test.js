// Unit tests for the films search form rules (domain layer, pure functions).
// No API involved: the films come from the captured SWAPI fixtures.
import { describe, expect, it } from 'vitest'
import { films } from '../../test/fixtures'
import {
  applyFilmFilters,
  createFilmFiltersSchema,
  defaultFilmFilters,
  filtersFromSearchParams,
  filtersToSearchParams,
} from './filmFilters'

const schema = createFilmFiltersSchema(2026)
const valid = { q: '', from: '', to: '', sort: 'episode' }

/** The error messages a form submission would show, keyed by field. */
function errors(values) {
  const result = schema.safeParse({ ...valid, ...values })
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]))
}

// The form's validation: year bounds, range order, text length and trimming.
describe('film filters schema', () => {
  it('accepts empty filters', () => {
    expect(errors({})).toEqual({})
  })

  it('accepts the boundary years', () => {
    expect(errors({ from: '1977', to: '2026' })).toEqual({})
  })

  it('accepts a single-year range', () => {
    expect(errors({ from: '1999', to: '1999' })).toEqual({})
  })

  it.each(['1976', '2027', '99', '19777', '20x6'])('rejects the year %s', (year) => {
    expect(errors({ from: year })).toEqual({ from: 'Enter a year from 1977 to 2026.' })
  })

  it('rejects a range that ends before it starts, on the "to" field', () => {
    expect(errors({ from: '2000', to: '1990' })).toEqual({
      to: 'The end year must be the same as or after the start year.',
    })
  })

  it('reports only the bad year, not a range error, when one year is invalid', () => {
    expect(errors({ from: 'abc', to: '2000' })).toEqual({
      from: 'Enter a year from 1977 to 2026.',
    })
  })

  it('rejects very long search text', () => {
    expect(errors({ q: 'x'.repeat(101) })).toEqual({ q: 'Use 100 characters or fewer.' })
  })

  it('trims the search text', () => {
    expect(schema.parse({ ...valid, q: '  hope ' }).q).toBe('hope')
  })
})

// Filters survive a round trip through the URL, and a hand-edited URL never breaks the page.
describe('URL query string', () => {
  it('round-trips filters', () => {
    /** @type {import('./filmFilters').FilmFilters} */
    const filters = { q: 'hope', from: '1977', to: '1983', sort: 'release' }
    const params = filtersToSearchParams(filters)
    expect(params.toString()).toBe('q=hope&from=1977&to=1983&sort=release')
    expect(filtersFromSearchParams(params, 2026)).toEqual(filters)
  })

  it('leaves defaults out of the URL', () => {
    expect(filtersToSearchParams(defaultFilmFilters).toString()).toBe('')
  })

  it('ignores invalid values in a hand-edited URL', () => {
    const params = new URLSearchParams('q=hope&from=abc&to=1983&sort=random')
    expect(filtersFromSearchParams(params, 2026)).toEqual({
      ...defaultFilmFilters,
      q: 'hope',
      to: '1983',
    })
  })

  it('drops a reversed year range from the URL', () => {
    const params = new URLSearchParams('from=2000&to=1990')
    expect(filtersFromSearchParams(params, 2026)).toEqual(defaultFilmFilters)
  })
})

// Search, year range and sort are applied together, in that order.
describe('applyFilmFilters', () => {
  it('filters by text, then year range, then sorts', () => {
    const result = applyFilmFilters(films, {
      q: 'lucas',
      from: '1999',
      to: '2005',
      sort: 'release',
    })
    expect(result.map((f) => f.title)).toEqual([
      'The Phantom Menace',
      'Attack of the Clones',
      'Revenge of the Sith',
    ])
  })

  it('treats an open-ended range as unbounded', () => {
    const result = applyFilmFilters(films, { ...defaultFilmFilters, to: '1980' })
    expect(result.map((f) => f.title)).toEqual(['A New Hope', 'The Empire Strikes Back'])
  })

  it('returns everything in episode order by default', () => {
    expect(applyFilmFilters(films, defaultFilmFilters).map((f) => f.episode_id)).toEqual([
      1, 2, 3, 4, 5, 6,
    ])
  })
})
