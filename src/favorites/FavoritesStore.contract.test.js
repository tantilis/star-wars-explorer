// Contract test: both FavoritesStore implementations behave the same way, so
// either can be given to FavoritesProvider.
import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalStorageFavoritesStore, createMemoryFavoritesStore } from './favoritesStore'

const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

beforeEach(() => localStorage.clear())

describe.each([
  ['localStorage', () => createLocalStorageFavoritesStore(localStorage, 'contract')],
  ['memory', () => createMemoryFavoritesStore()],
])('%s store satisfies the FavoritesStore contract', (_name, create) => {
  it('has load and save', () => {
    const store = create()
    expect(typeof store.load).toBe('function')
    expect(typeof store.save).toBe('function')
  })

  it('starts empty and returns what was saved', () => {
    const store = create()
    expect(store.load()).toEqual([])
    store.save([hope])
    expect(store.load()).toEqual([hope])
  })
})
