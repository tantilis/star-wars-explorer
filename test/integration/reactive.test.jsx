// Integration tests for live UI updates (state → re-render) through the whole
// app: one user action updates every part of the screen that depends on it,
// with no page reload. MSW answers the API at the network level; the router is
// in memory, so "the URL" is the router location shown by a small probe.
//
// jsdom has no layout engine (no CSS media queries, sizes or positions), so
// responsive layout is proven only in Playwright (e2e/specs/breakpoints.spec.js
// and resize.spec.js); e2e/specs/reactive.spec.js repeats these behaviors in a
// real browser.
import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useLocation, useNavigate } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppLayout } from '@/app/routes'
import { createMemoryFavoritesStore } from '@/favorites/favoritesStore'
import { films } from '../fixtures'
import { server } from '../msw/server'
import { swapiUrl } from '../msw/handlers'
import { renderWithProviders } from '../renderWithProviders'

/** Shows the router's current query string, and Back/Forward buttons. */
function RouterProbe() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      {/* A plain element: <output> would add a second role="status". */}
      <p data-testid="query-string">{location.search}</p>
      <button onClick={() => navigate(-1)}>Back</button>
      <button onClick={() => navigate(1)}>Forward</button>
    </>
  )
}

/** The app plus the router probe. */
const app = (
  <>
    <AppLayout />
    <RouterProbe />
  </>
)

const filmTitles = () =>
  within(screen.getByRole('list', { name: 'Films' }))
    .getAllByRole('heading')
    .map((h) => h.textContent)

// Favorites: the star, the header count and its live-region announcement stay in step.
describe('favorites update everywhere at once', () => {
  it('starring a film updates the header count and announces it', async () => {
    const { user } = renderWithProviders(app)
    await user.click(await screen.findByRole('button', { name: 'Favorite A New Hope' }))

    expect(screen.getByRole('button', { name: 'Favorite A New Hope' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('link', { name: 'Favorites (1)' })).toBeInTheDocument()
    // The header's polite live region (a <p aria-live="polite">, which has no
    // role to query by, so it is found by its text).
    expect(screen.getByText('1 favorite')).toHaveAttribute('aria-live', 'polite')
  })

  it('unstarring on the favorites page removes the item and updates the count', async () => {
    const favoritesStore = createMemoryFavoritesStore([
      { url: films[0].url, kind: 'films', name: 'A New Hope' },
      { url: films[1].url, kind: 'films', name: 'The Empire Strikes Back' },
    ])
    const { user } = renderWithProviders(app, { route: '/favorites', favoritesStore })
    const list = await screen.findByRole('list', { name: 'Favorite films' })

    await user.click(screen.getByRole('button', { name: 'Favorite A New Hope' }))
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(within(list).queryByRole('link', { name: 'A New Hope' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Favorites (1)' })).toBeInTheDocument()
    expect(screen.getByText('1 favorite')).toBeInTheDocument()
  })
})

// Search: the result count, the list and the URL change together, and history restores them.
describe('search updates results and URL together', () => {
  it('a search updates the count, the list and the query string', async () => {
    const { user } = renderWithProviders(app)
    await screen.findByRole('list', { name: 'Films' })
    expect(screen.getByRole('status')).toHaveTextContent('6 films')

    await user.type(screen.getByLabelText('Title, director or producer'), 'of the{Enter}')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('3 films match'))
    expect(filmTitles()).toHaveLength(3)
    expect(screen.getByTestId('query-string')).toHaveTextContent('?q=of+the')
  })

  it('Back and Forward restore the previous filters and results', async () => {
    const { user } = renderWithProviders(app)
    await screen.findByRole('list', { name: 'Films' })
    const search = () => screen.getByLabelText('Title, director or producer')

    await user.type(search(), 'of the{Enter}')
    await waitFor(() => expect(filmTitles()).toHaveLength(3))
    await user.clear(search())
    await user.type(search(), 'empire{Enter}')
    await waitFor(() => expect(filmTitles()).toEqual(['The Empire Strikes Back']))

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await waitFor(() => expect(filmTitles()).toHaveLength(3))
    expect(search()).toHaveValue('of the')
    await user.click(screen.getByRole('button', { name: 'Forward' }))
    await waitFor(() => expect(filmTitles()).toEqual(['The Empire Strikes Back']))
    expect(search()).toHaveValue('empire')
  })
})

// Film page: tabs swap the panel in place, and its item count matches the tab label.
describe('film page updates in place', () => {
  it('switching tabs shows that relation with as many items as its tab says', async () => {
    const { user } = renderWithProviders(app, { route: '/films/1' })
    await screen.findByRole('list', { name: 'Characters' })

    for (const name of ['Planets', 'Starships', 'Characters']) {
      const tab = screen.getByRole('tab', { name: new RegExp(`^${name} \\(`) })
      await user.click(tab)
      expect(tab).toHaveAttribute('aria-selected', 'true')
      const count = Number(tab.textContent.match(/\((\d+)\)/)[1])
      const list = within(screen.getByRole('tabpanel')).getByRole('list', { name })
      expect(within(list).getAllByRole('listitem')).toHaveLength(count)
    }
  })

  it('the crawl button pauses and plays, and says which it will do next', async () => {
    const { user } = renderWithProviders(app, { route: '/films/1' })
    await user.click(await screen.findByRole('button', { name: 'Pause crawl' }))
    expect(screen.getByRole('button', { name: 'Play crawl' })).toBeInTheDocument()
    expect(document.querySelector('.crawl-text')).toHaveAttribute('data-paused', 'true')

    await user.click(screen.getByRole('button', { name: 'Play crawl' }))
    expect(screen.getByRole('button', { name: 'Pause crawl' })).toBeInTheDocument()
    expect(document.querySelector('.crawl-text')).toHaveAttribute('data-paused', 'false')
  })
})

// Errors: Try again swaps the error panel for the data without leaving the page.
describe('retry recovers in place', () => {
  it('Try again replaces the error with the films', async () => {
    let fail = true
    server.use(
      http.get(swapiUrl('/films'), () =>
        fail ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(films),
      ),
    )
    const { user } = renderWithProviders(app)
    const alert = await screen.findByRole('alert')

    fail = false
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(filmTitles()).toHaveLength(6))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

// The film page's open tab lives in the URL (?tab=), so Back from a record
// opened in a tab returns to that tab, and a link can open a tab directly.
describe('film tabs in the URL', () => {
  it('returns to the open tab on Back, without adding history entries for tab changes', async () => {
    const { user } = renderWithProviders(app)
    await user.click(await screen.findByRole('link', { name: 'A New Hope' }))
    const planetsTab = await screen.findByRole('tab', { name: 'Planets (2)' })
    await user.click(planetsTab)
    expect(screen.getByTestId('query-string')).toHaveTextContent('?tab=planets')
    // Focus stays on the tab (it doesn't jump to the page heading like a new page).
    expect(planetsTab).toHaveFocus()

    const planets = await screen.findByRole('list', { name: 'Planets' })
    await user.click(await within(planets).findByRole('link', { name: 'Tatooine' }))
    await screen.findByRole('heading', { level: 1, name: 'Tatooine' })

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByRole('tab', { name: 'Planets (2)' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    // One more Back reaches the films list: the tab change replaced the entry.
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByRole('list', { name: 'Films' })).toBeInTheDocument()
  })

  it('opens the tab named in the URL', async () => {
    renderWithProviders(app, { route: '/films/1?tab=starships' })
    expect(await screen.findByRole('tab', { name: /^Starships/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('ignores an unknown tab name', async () => {
    renderWithProviders(app, { route: '/films/1?tab=bogus' })
    expect(await screen.findByRole('tab', { name: /^Characters/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })
})
