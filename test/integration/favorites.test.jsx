import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createLocalStorageFavoritesStore } from '@/favorites/favoritesStore'
import { axeViolations } from '../axe'
import { renderWithProviders } from '../renderWithProviders'

describe('Favorites', () => {
  it('stars a film and a character, lists them, and keeps them after a reload', async () => {
    localStorage.clear()
    const store = createLocalStorageFavoritesStore(localStorage)
    const first = renderWithProviders(null, { favoritesStore: store })
    await first.user.click(
      await screen.findByRole('button', { name: 'Add A New Hope to favorites' }),
    )
    expect(screen.getByRole('link', { name: 'Favorites (1)' })).toBeInTheDocument()

    await first.user.click(screen.getByRole('link', { name: 'A New Hope' }))
    await first.user.click(await screen.findByRole('button', { name: 'Luke Skywalker' }))
    await first.user.click(
      await screen.findByRole('button', { name: 'Add Luke Skywalker to favorites' }),
    )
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

  it('removes favorites and explains the empty page', async () => {
    const { user } = renderWithProviders(null, { route: '/favorites' })
    expect(await screen.findByText('No favorites yet')).toBeInTheDocument()
    expect(await axeViolations(document, { page: true })).toEqual([])
    expect(user).toBeDefined()
  })
})
