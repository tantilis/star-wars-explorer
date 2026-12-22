// Unit tests for the two FavoritesStore implementations (favorites layer).
// No API involved: jsdom's real localStorage, plus a hand-made broken Storage.
import { describe, expect, it } from 'vitest'
import { createLocalStorageFavoritesStore, createMemoryFavoritesStore } from './favoritesStore'

const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

// Pins down round-tripping and the fall back to [] for missing, corrupt, tampered or blocked storage.
describe('createLocalStorageFavoritesStore', () => {
  it('saves and loads favorites', () => {
    const store = createLocalStorageFavoritesStore(localStorage, 'test-favorites')
    store.save([hope])
    expect(createLocalStorageFavoritesStore(localStorage, 'test-favorites').load()).toEqual([hope])
  })

  it('starts empty when nothing is stored', () => {
    expect(createLocalStorageFavoritesStore(localStorage, 'missing').load()).toEqual([])
  })

  it('starts empty when the stored value is not JSON', () => {
    localStorage.setItem('corrupt', '{oops')
    expect(createLocalStorageFavoritesStore(localStorage, 'corrupt').load()).toEqual([])
  })

  it('starts empty when the stored value has the wrong shape', () => {
    localStorage.setItem('tampered', JSON.stringify([{ url: 'javascript:alert(1)', name: 1 }]))
    expect(createLocalStorageFavoritesStore(localStorage, 'tampered').load()).toEqual([])
  })

  it('keeps working when storage is unavailable', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
    }
    const store = createLocalStorageFavoritesStore(broken, 'x')
    expect(store.load()).toEqual([])
    expect(() => store.save([hope])).not.toThrow()
  })
})

// Pins down that the memory store returns what was last saved.
describe('createMemoryFavoritesStore', () => {
  it('holds favorites in memory', () => {
    const store = createMemoryFavoritesStore([hope])
    expect(store.load()).toEqual([hope])
    store.save([])
    expect(store.load()).toEqual([])
  })
})
