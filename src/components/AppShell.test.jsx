// Component tests for the page frame (AppShell). Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, and this one takes no API data.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { AppShell } from './AppShell'

/** @type {import('@/favorites/favoritesReducer').Favorite} */
const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

// Landmarks, skip link, navigation state and the external data credit.
describe('AppShell', () => {
  it('has a skip link, landmarks and the data credit', async () => {
    renderUi(
      <AppShell>
        <h1>Page</h1>
      </AppShell>,
      { favorites: [hope] },
    )
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('swapi.info')
    expect(screen.getByRole('link', { name: 'Favorites (1)' })).toHaveAttribute(
      'href',
      '/favorites',
    )
    expect(screen.getByRole('link', { name: 'swapi.info' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    )
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('marks the current section in the navigation', () => {
    renderUi(
      <AppShell>
        <h1>Favorites</h1>
      </AppShell>,
      { route: '/favorites' },
    )
    expect(screen.getByRole('link', { name: 'Favorites (0)' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
