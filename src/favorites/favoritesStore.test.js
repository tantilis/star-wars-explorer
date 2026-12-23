// Unit tests for the two FavoritesStore implementations (favorites layer).
// No API involved: jsdom's real localStorage, plus a hand-made broken Storage.
import { describe, expect, it } from 'vitest'
import { createLocalStorageFavoritesStore, createMemoryFavoritesStore } from './favoritesStore'

/** @type {import('@/favorites/favoritesReducer').Favorite} */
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

  // localStorage is user-editable: everything read back is untrusted input.
  it.each([
    ['an unknown kind', [{ ...hope, kind: 'planets', url: 'https://swapi.info/api/planets/1' }]],
    ['a name of the wrong type', [{ ...hope, name: 42 }]],
    ['an https link to another site', [{ ...hope, url: 'https://evil.example/api/films/1' }]],
    ['a link that is not a record', [{ ...hope, url: 'https://swapi.info/api/films/../people' }]],
    ['a kind that does not match its link', [{ ...hope, url: 'https://swapi.info/api/people/1' }]],
    ['an over-long name', [{ ...hope, name: 'x'.repeat(201) }]],
    [
      'too many entries',
      Array.from({ length: 501 }, (_, i) => ({ ...hope, url: `${hope.url}${i}` })),
    ],
    ['a list that is not an array', { 0: hope }],
  ])('starts empty when the stored value has %s', (_label, stored) => {
    localStorage.setItem('untrusted', JSON.stringify(stored))
    expect(createLocalStorageFavoritesStore(localStorage, 'untrusted').load()).toEqual([])
  })

  it('does not even parse a stored value larger than any real list', () => {
    // 100 KB is far beyond 500 favorites; a bigger value is not ours.
    localStorage.setItem('huge', JSON.stringify([hope]) + ' '.repeat(100_000))
    expect(createLocalStorageFavoritesStore(localStorage, 'huge').load()).toEqual([])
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
