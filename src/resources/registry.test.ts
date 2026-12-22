import { describe, expect, it } from 'vitest'
import { fixture, films } from '../../test/fixtures'
import { isResourceKind } from '@/domain/ids'
import { RESOURCE_KINDS, type ResourceKind, type ResourceMap } from '@/domain/types'
import { getDefinition, registry } from './registry'

/** One real record per kind, from the captured fixtures. */
const samples: { [K in ResourceKind]: ResourceMap[K] } = {
  films: films[0],
  people: fixture('people', '1') as ResourceMap['people'],
  planets: fixture('planets', '1') as ResourceMap['planets'],
  starships: fixture('starships', '12') as ResourceMap['starships'],
  vehicles: fixture('vehicles', '14') as ResourceMap['vehicles'],
  species: fixture('species', '2') as ResourceMap['species'],
}

describe.each(RESOURCE_KINDS)('registry entry for %s', (kind) => {
  // Widen to the generic definition so one contract runs for every kind.
  const definition = registry[kind] as unknown as ReturnType<typeof getDefinition<typeof kind>>
  const sample = samples[kind]

  it('is registered under its own kind', () => {
    expect(definition.kind).toBe(kind)
  })

  it('builds the route path from an id', () => {
    expect(definition.path('3')).toBe(`/${kind}/3`)
  })

  it('names a record', () => {
    expect(definition.nameOf(sample).length).toBeGreaterThan(0)
  })

  it('has singular and plural labels', () => {
    expect(definition.singular).toBeTruthy()
    expect(definition.plural).toBeTruthy()
  })

  it('formats every field as non-empty text', () => {
    expect(definition.fields.length).toBeGreaterThan(0)
    const unreadable = definition.fields
      .filter(
        (field) =>
          !/\S/.test(field.value(sample)) || /NaN|undefined|null/.test(field.value(sample)),
      )
      .map((field) => field.label)
    expect(unreadable).toEqual([])
  })

  it('links only to known kinds, with URLs of that kind', () => {
    const badLinks = definition.relations.filter(
      (relation) =>
        !isResourceKind(relation.kind) ||
        relation.urls(sample).some((url) => !url.includes(`/${relation.kind}/`)),
    )
    expect(badLinks.map((relation) => relation.label)).toEqual([])
  })
})

describe('getDefinition', () => {
  it('names films by title', () => {
    expect(getDefinition('films').nameOf(films[0])).toBe(films[0].title)
  })

  it('names other records by name', () => {
    expect(getDefinition('people').nameOf(samples.people)).toBe('Luke Skywalker')
  })

  it('formats person facts with units', () => {
    const facts = getDefinition('people').fields.map((f) => [f.label, f.value(samples.people)])
    expect(facts).toContainEqual(['Height', '172 cm'])
    expect(facts).toContainEqual(['Mass', '77 kg'])
  })

  it('links a person to their homeworld', () => {
    const homeworld = getDefinition('people').relations.find((r) => r.label === 'Homeworld')
    expect(homeworld?.urls(samples.people)).toEqual(['https://swapi.info/api/planets/1'])
  })

  it('handles species without a homeworld', () => {
    const homeworld = getDefinition('species').relations.find((r) => r.label === 'Homeworld')
    expect(homeworld?.urls(samples.species)).toEqual([])
  })

  it('lists a film’s characters first', () => {
    expect(getDefinition('films').relations[0]).toMatchObject({
      label: 'Characters',
      kind: 'people',
    })
  })
})
