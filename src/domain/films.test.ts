import { describe, expect, it } from 'vitest'
import films from '../../test/fixtures/films.json'
import type { Film } from './types'
import { filterFilms, sortFilms } from './films'

const all = films as Film[]

describe('sortFilms', () => {
  it('sorts by episode number', () => {
    expect(sortFilms(all, 'episode').map((f) => f.episode_id)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('sorts by release date', () => {
    expect(sortFilms(all, 'release').map((f) => f.episode_id)).toEqual([4, 5, 6, 1, 2, 3])
  })

  it('does not change the input array', () => {
    const before = all.map((f) => f.episode_id)
    sortFilms(all, 'episode')
    expect(all.map((f) => f.episode_id)).toEqual(before)
  })
})

describe('filterFilms', () => {
  it('matches the title case-insensitively and ignores surrounding spaces', () => {
    expect(filterFilms(all, ' hope ').map((f) => f.title)).toEqual(['A New Hope'])
  })

  it('matches the director (and producers, who are searched too)', () => {
    const titles = filterFilms(all, 'lucas').map((f) => f.title)
    const directedByLucas = all.filter((f) => f.director === 'George Lucas').map((f) => f.title)
    expect(titles).toEqual(expect.arrayContaining(directedByLucas))
    expect(titles).toContain('Return of the Jedi') // George Lucas produced it
    expect(titles).not.toContain('The Empire Strikes Back') // no Lucas credit in SWAPI
  })

  it('matches producers', () => {
    expect(filterFilms(all, 'kurtz').map((f) => f.title)).toContain('A New Hope')
  })

  it('returns every film for a blank query', () => {
    expect(filterFilms(all, '   ')).toHaveLength(6)
  })
})
