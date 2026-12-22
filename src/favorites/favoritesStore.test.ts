import { describe, expect, it } from 'vitest'
import type { Favorite } from './favoritesReducer'
import { createLocalStorageFavoritesStore, createMemoryFavoritesStore } from './favoritesStore'

const hope: Favorite = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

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
    } as unknown as Storage
    const store = createLocalStorageFavoritesStore(broken, 'x')
    expect(store.load()).toEqual([])
    expect(() => store.save([hope])).not.toThrow()
  })
})

describe('createMemoryFavoritesStore', () => {
  it('holds favorites in memory', () => {
    const store = createMemoryFavoritesStore([hope])
    expect(store.load()).toEqual([hope])
    store.save([])
    expect(store.load()).toEqual([])
  })
})
