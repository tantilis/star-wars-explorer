// Unit tests for the zod response schemas (domain layer). No API involved:
// real payloads come from the captured SWAPI fixtures, and the failure cases
// are fixtures with one field broken.
import { describe, expect, it } from 'vitest'
import { films, fixture } from '../../test/fixtures'
import { filmListSchema, schemas } from './schemas'

/**
 * One captured record of each kind except films: [kind, id].
 * @type {Array<[import('./types').ResourceKind, string]>}
 */
const capturedRecords = [
  ['people', '1'],
  ['planets', '1'],
  ['starships', '12'],
  ['vehicles', '14'],
  ['species', '2'],
]

// Real SWAPI payloads pass; missing fields, wrong types and unsafe links are rejected.
describe('SWAPI response schemas', () => {
  it('accept the real films payload', () => {
    expect(filmListSchema.safeParse(films).success).toBe(true)
  })

  it.each(capturedRecords)('accept a real %s record', (kind, id) => {
    expect(schemas[kind].safeParse(fixture(kind, id)).success).toBe(true)
  })

  it('accept a species without a homeworld', () => {
    expect(schemas.species.parse(fixture('species', '2')).homeworld).toBeNull()
  })

  it('reject a record with a missing field', () => {
    const { name: _omit, ...nameless } = fixture('people', '1')
    expect(schemas.people.safeParse(nameless).success).toBe(false)
  })

  it('reject a number sent as the wrong type', () => {
    const film = { ...films[0], episode_id: 'four' }
    expect(schemas.films.safeParse(film).success).toBe(false)
  })

  it('reject links that are not https URLs', () => {
    const person = { ...fixture('people', '1'), homeworld: 'javascript:alert(1)' }
    expect(schemas.people.safeParse(person).success).toBe(false)
  })

  it('reject something that is not a list where a list is expected', () => {
    expect(filmListSchema.safeParse({ results: films }).success).toBe(false)
  })
})
