// Tests for FavoritesProvider + useFavorites (favorites layer). No API
// involved: a memory FavoritesStore is injected, so each test can also check
// what was saved. renderHook runs the hook inside the provider.
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createMemoryFavoritesStore } from './favoritesStore'
import { FavoritesProvider, useFavorites } from './FavoritesContext'

/** @type {import('@/favorites/favoritesReducer').Favorite} */
const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

function setup(initial = []) {
  const store = createMemoryFavoritesStore(initial)
  const wrapper = ({ children }) => <FavoritesProvider store={store}>{children}</FavoritesProvider>
  return { store, ...renderHook(() => useFavorites(), { wrapper }) }
}

// Pins down loading from the store, toggle/remove/clear, saving each change, and the missing-provider error.
describe('useFavorites', () => {
  it('starts from what the store holds', () => {
    const { result } = setup([hope])
    expect(result.current.favorites).toEqual([hope])
    expect(result.current.isFavorite(hope.url)).toBe(true)
  })

  it('toggles a favorite on and off and saves each change', () => {
    const { result, store } = setup()
    act(() => result.current.toggle(hope))
    expect(result.current.isFavorite(hope.url)).toBe(true)
    expect(store.load()).toEqual([hope])

    act(() => result.current.toggle(hope))
    expect(result.current.favorites).toEqual([])
    expect(store.load()).toEqual([])
  })

  it('removes and clears', () => {
    const { result } = setup([hope])
    act(() => result.current.remove(hope.url))
    expect(result.current.favorites).toEqual([])
    act(() => result.current.toggle(hope))
    act(() => result.current.clear())
    expect(result.current.favorites).toEqual([])
  })

  it('throws a clear error outside the provider', () => {
    expect(() => renderHook(() => useFavorites())).toThrow(
      'useFavorites must be used within FavoritesProvider',
    )
  })
})
