import { describe, expect, it } from 'vitest'
import { favoritesReducer, type Favorite } from './favoritesReducer'

const hope: Favorite = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }
const luke: Favorite = {
  url: 'https://swapi.info/api/people/1',
  kind: 'people',
  name: 'Luke Skywalker',
}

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

  it('never mutates the previous state', () => {
    const state = Object.freeze([hope]) as Favorite[]
    expect(() => favoritesReducer(state, { type: 'add', favorite: luke })).not.toThrow()
    expect(state).toEqual([hope])
  })
})
