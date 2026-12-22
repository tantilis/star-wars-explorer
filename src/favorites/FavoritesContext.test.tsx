import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { Favorite } from './favoritesReducer'
import { createMemoryFavoritesStore } from './favoritesStore'
import { FavoritesProvider, useFavorites } from './FavoritesContext'

const hope: Favorite = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

function setup(initial: Favorite[] = []) {
  const store = createMemoryFavoritesStore(initial)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <FavoritesProvider store={store}>{children}</FavoritesProvider>
  )
  return { store, ...renderHook(() => useFavorites(), { wrapper }) }
}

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
