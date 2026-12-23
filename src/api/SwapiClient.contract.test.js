// Contract test (api layer): in JavaScript nothing checks at compile time that
// the real client and the test fake both implement SwapiClient, so this test
// does it. Either can be injected anywhere a SwapiClient is expected (Liskov).
// The HTTP client runs against MSW, which serves the captured fixtures; the
// FakeSwapiClient reads the same fixtures directly.
import { describe, expect, it } from 'vitest'
import { filmListSchema, schemas } from '@/domain/schemas'
import { FakeSwapiClient } from '../../test/fakeSwapiClient'
import { createHttpSwapiClient } from './httpSwapiClient'
import { SWAPI_CLIENT_METHODS } from './SwapiClient'

/** The methods a SwapiClient is missing (empty = satisfies the contract). */
const missingMethods = (client) =>
  SWAPI_CLIENT_METHODS.filter((name) => typeof client?.[name] !== 'function')

// The checker itself catches a client with missing methods.
describe('missingMethods (the contract check itself)', () => {
  it('flags an object without the methods', () => {
    expect(missingMethods({ getFilms: () => {} })).toEqual(['getResource', 'getByUrl', 'getAll'])
  })
})

// Both implementations have every method, resolve to schema-valid data, and
// report a missing record the same way.
describe.each([
  ['createHttpSwapiClient', () => createHttpSwapiClient()],
  ['FakeSwapiClient', () => new FakeSwapiClient()],
])('%s satisfies the SwapiClient contract', (_name, create) => {
  it('has every method', () => {
    expect(missingMethods(create())).toEqual([])
  })

  it('getFilms resolves to valid films', async () => {
    const result = create().getFilms()
    expect(result).toBeInstanceOf(Promise)
    expect(filmListSchema.safeParse(await result).success).toBe(true)
  })

  it('getResource resolves to a valid record', async () => {
    expect(schemas.people.safeParse(await create().getResource('people', '1')).success).toBe(true)
  })

  it('getByUrl resolves to a valid record', async () => {
    const planet = await create().getByUrl('https://swapi.info/api/planets/1')
    expect(schemas.planets.safeParse(planet).success).toBe(true)
  })

  it('getAll resolves to every record of one kind, each valid', async () => {
    const people = await create().getAll('people')
    expect(people.length).toBeGreaterThan(1)
    for (const person of people) expect(schemas.people.safeParse(person).success).toBe(true)
    expect(people.map((p) => p.name)).toContain('Luke Skywalker')
  })

  it('getAll rejects an unknown kind with a not-found ApiError', async () => {
    // Cast: the point is a kind outside ResourceKind, e.g. from a bad link.
    const kind = /** @type {import('@/domain/types').ResourceKind} */ (
      /** @type {unknown} */ ('wookiees')
    )
    await expect(create().getAll(kind)).rejects.toMatchObject({
      name: 'ApiError',
      isNotFound: true,
    })
  })

  it('rejects an unknown record with a not-found ApiError', async () => {
    await expect(create().getResource('people', '999')).rejects.toMatchObject({
      name: 'ApiError',
      isNotFound: true,
    })
  })
})
