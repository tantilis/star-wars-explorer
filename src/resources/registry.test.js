// Tests for the resource registry (resources layer). No API involved: each
// kind's definition is run against one real record from the captured fixtures.
import { describe, expect, it } from 'vitest'
import { fixture, films } from '../../test/fixtures'
import { isResourceKind } from '@/domain/ids'
import { RESOURCE_KINDS } from '@/domain/types'
import { getDefinition, registry } from './registry'

/** One real record per kind, from the captured fixtures. */
const samples = {
  films: films[0],
  people: fixture('people', '1'),
  planets: fixture('planets', '1'),
  starships: fixture('starships', '12'),
  vehicles: fixture('vehicles', '14'),
  species: fixture('species', '2'),
}

// Every kind's entry routes, names, formats and links its sample record correctly.
describe.each(RESOURCE_KINDS)('registry entry for %s', (kind) => {
  // Widen to the generic definition so one contract runs for every kind.
  const definition = registry[kind]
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

// The comma-separated producer string is split and formatted.
describe('film producers', () => {
  const producers = (producer) =>
    getDefinition('films')
      .fields.find((f) => f.label === 'Producers')
      .value({ ...films[0], producer })

  it('lists each producer', () => {
    expect(producers('Gary Kurtz, Rick McCallum')).toBe('Gary Kurtz and Rick McCallum')
  })

  it('shows a dash when there are none, and formats placeholders', () => {
    expect(producers('')).toBe('—')
    expect(producers('unknown')).toBe('Unknown')
  })
})

// Spot checks of specific entries: names, units and optional homeworld links.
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

// Contract: in JavaScript nothing checks entry shapes at compile time, so this
// pins every entry to the ResourceDefinition shape (types of each member).
describe.each(RESOURCE_KINDS)('registry entry for %s has the ResourceDefinition shape', (kind) => {
  const d = registry[kind]
  it('has the right member types', () => {
    expect(typeof d.singular).toBe('string')
    expect(typeof d.plural).toBe('string')
    expect(typeof d.path).toBe('function')
    expect(typeof d.nameOf).toBe('function')
    expect(d.icon).toBeTruthy()
    expect(Array.isArray(d.fields)).toBe(true)
    expect(Array.isArray(d.relations)).toBe(true)
    for (const f of d.fields)
      expect([typeof f.label, typeof f.value]).toEqual(['string', 'function'])
    for (const r of d.relations) {
      expect([typeof r.label, typeof r.kind, typeof r.urls]).toEqual([
        'string',
        'string',
        'function',
      ])
    }
  })
})
