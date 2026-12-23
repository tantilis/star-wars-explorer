// Contract test for the FavoritesStore interface (favorites layer): both
// implementations behave the same way, so either can be given to
// FavoritesProvider (Liskov substitution). No API involved; the localStorage
// store uses jsdom's localStorage, cleared before each test.
import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalStorageFavoritesStore, createMemoryFavoritesStore } from './favoritesStore'

/** @type {import('@/favorites/favoritesReducer').Favorite} */
const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

beforeEach(() => localStorage.clear())

// The same tests run once per implementation (describe.each); %s becomes its name.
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
