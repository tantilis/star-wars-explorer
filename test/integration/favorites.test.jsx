// Integration tests for favorites/ through the whole app: starring from the
// pages, the Favorites page, persistence through the FavoritesStore contract
// (localStorage and in-memory implementations) and focus after removal.
// MSW answers the API at the network level.
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createLocalStorageFavoritesStore,
  createMemoryFavoritesStore,
} from '@/favorites/favoritesStore'
import { films } from '../fixtures'
import { axeViolations } from '../axe'
import { renderWithProviders } from '../renderWithProviders'

// Starred items are listed, survive a reload, and can be removed without losing focus.
describe('Favorites', () => {
  it('stars a film and a character, lists them, and keeps them after a reload', async () => {
    // jsdom provides a real localStorage; start empty so earlier tests can't leak in.
    localStorage.clear()
    const store = createLocalStorageFavoritesStore(localStorage)
    const first = renderWithProviders(null, { favoritesStore: store })
    await first.user.click(await screen.findByRole('button', { name: 'Favorite A New Hope' }))
    expect(screen.getByRole('link', { name: 'Favorites (1)' })).toBeInTheDocument()

    await first.user.click(screen.getByRole('link', { name: 'A New Hope' }))
    await first.user.click(await screen.findByRole('button', { name: 'Luke Skywalker' }))
    await first.user.click(await screen.findByRole('button', { name: 'Favorite Luke Skywalker' }))
    first.unmount()

    // A fresh app reading the same storage: like reloading the page.
    renderWithProviders(null, {
      route: '/favorites',
      favoritesStore: createLocalStorageFavoritesStore(localStorage),
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Favorites' })).toBeInTheDocument()
    const films = screen.getByRole('list', { name: 'Favorite films' })
    expect(within(films).getByRole('link', { name: 'A New Hope' })).toHaveAttribute(
      'href',
      '/films/1',
    )
    const people = screen.getByRole('list', { name: 'Favorite characters' })
    expect(within(people).getByRole('link', { name: 'Luke Skywalker' })).toBeInTheDocument()
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('removes favorites without losing keyboard focus, then explains the empty page', async () => {
    const favoritesStore = createMemoryFavoritesStore([
      { url: films[0].url, kind: 'films', name: 'A New Hope' },
      { url: films[1].url, kind: 'films', name: 'The Empire Strikes Back' },
    ])
    const { user } = renderWithProviders(null, { route: '/favorites', favoritesStore })
    const heading = await screen.findByRole('heading', { level: 1, name: 'Favorites' })

    // Unstarring removes the item (and its button); focus goes to the heading, not <body>.
    await user.click(screen.getByRole('button', { name: /A New Hope/ }))
    expect(screen.queryByRole('link', { name: 'A New Hope' })).toBeNull()
    expect(heading).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Remove all favorites' }))
    expect(await screen.findByText('No favorites yet')).toBeInTheDocument()
    expect(heading).toHaveFocus()
    expect(await axeViolations(document, { page: true })).toEqual([])
  })
})
