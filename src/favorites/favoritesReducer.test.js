// Unit tests for the favorites reducer (favorites layer). Pure function in,
// value out: no React, no storage, no API to fake.
import { describe, expect, it } from 'vitest'
import { favoritesReducer } from './favoritesReducer'

/** @type {import('@/favorites/favoritesReducer').Favorite} */
const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }
/** @type {import('@/favorites/favoritesReducer').Favorite} */
const luke = {
  url: 'https://swapi.info/api/people/1',
  kind: 'people',
  name: 'Luke Skywalker',
}

// Pins down each action's result and that the previous state is never mutated.
describe('favoritesReducer', () => {
  it('adds a favorite to the end', () => {
    expect(favoritesReducer([hope], { type: 'add', favorite: luke })).toEqual([hope, luke])
  })

  it('ignores adding something already favorited', () => {
    const state = [hope]
    expect(favoritesReducer(state, { type: 'add', favorite: hope })).toBe(state)
  })

  it('removes a favorite by URL', () => {
    expect(favoritesReducer([hope, luke], { type: 'remove', url: hope.url })).toEqual([luke])
  })

  it('clears every favorite', () => {
    expect(favoritesReducer([hope, luke], { type: 'clear' })).toEqual([])
  })

  it('returns the same state for an action it does not know', () => {
    const state = [hope]
    // @ts-expect-error deliberately not a valid action: tests the run-time fallback for one
    expect(favoritesReducer(state, { type: 'unknown' })).toBe(state)
  })

  it('never mutates the previous state', () => {
    const state = Object.freeze([hope])
    expect(() => favoritesReducer(state, { type: 'add', favorite: luke })).not.toThrow()
    expect(state).toEqual([hope])
  })
})
