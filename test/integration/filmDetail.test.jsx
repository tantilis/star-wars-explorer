// Integration tests for the film detail page (pages/FilmDetailPage) and what
// hangs off it: relation tabs, the character sheet dialog, focus management on
// navigation, per-item failures and stale data between films. The whole app is
// rendered; MSW answers fetch, and single tests override a route with server.use.
import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { Link, useNavigate } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppLayout } from '@/app/routes'
import { films } from '../fixtures'
import { axeViolations } from '../axe'
import { server } from '../msw/server'
import { swapiUrl } from '../msw/handlers'
import { renderWithProviders } from '../renderWithProviders'

// A film's page shows its own data, related records and dialogs, with focus kept where users expect it.
describe('Film detail', () => {
  it('goes from the list to a film, its characters and a character bio', async () => {
    const { user } = renderWithProviders(null)
    await user.click(await screen.findByRole('link', { name: 'A New Hope' }))

    const heading = await screen.findByRole('heading', { level: 1, name: 'A New Hope' })
    // Shown in the page header and again at the top of the opening crawl.
    expect(screen.getAllByText('Episode IV')).toHaveLength(2)
    expect(screen.getByText('George Lucas')).toBeInTheDocument()
    expect(document.title).toBe('A New Hope — Star Wars Explorer')
    // Route change: focus moves to the new page's heading.
    await waitFor(() => expect(heading).toHaveFocus())

    const characters = await screen.findByRole('list', { name: 'Characters' })
    const luke = await within(characters).findByRole('button', { name: 'Luke Skywalker' })
    expect(screen.getByRole('tab', { name: 'Characters (5)' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(await axeViolations(document, { page: true })).toEqual([])

    await user.click(luke)
    const sheet = await screen.findByRole('dialog', { name: 'Luke Skywalker' })
    expect(sheet).toHaveTextContent('172 cm')
    expect(await axeViolations(document, { page: true })).toEqual([])

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(luke).toHaveFocus()
  })

  it('opens a film from the list without requesting that film again', async () => {
    // Count every request MSW sees (by path) while the user goes list → film.
    const requested = []
    const record = ({ request }) => requested.push(new URL(request.url).pathname)
    server.events.on('request:start', record)
    try {
      const { user } = renderWithProviders(null)
      await user.click(await screen.findByRole('link', { name: 'A New Hope' }))
      await screen.findByRole('heading', { level: 1, name: 'A New Hope' })
      await screen.findByRole('button', { name: 'Luke Skywalker' })
      // The list's copy of the film is reused; only the list and the characters are fetched.
      expect(requested).toContain('/api/films')
      expect(requested).not.toContain('/api/films/1')
    } finally {
      server.events.removeListener('request:start', record)
    }
  })

  it('moves focus to the heading on Back to the first page too', async () => {
    // A test-only button that goes back in the in-memory history, like the browser's Back.
    function BackButton() {
      const navigate = useNavigate()
      return <button onClick={() => navigate(-1)}>Back</button>
    }
    const { user } = renderWithProviders(
      <>
        <AppLayout />
        <BackButton />
      </>,
    )
    await user.click(await screen.findByRole('link', { name: 'A New Hope' }))
    await screen.findByRole('heading', { level: 1, name: 'A New Hope' })

    await user.click(screen.getByRole('button', { name: 'Back' }))
    const heading = await screen.findByRole('heading', { level: 1, name: 'The films' })
    await waitFor(() => expect(heading).toHaveFocus())
  })

  it('opens the full profile from the bio, with a homeworld link', async () => {
    const { user } = renderWithProviders(null, { route: '/films/1' })
    await user.click(await screen.findByRole('button', { name: 'Luke Skywalker' }))
    await user.click(await screen.findByRole('link', { name: 'View full profile' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Luke Skywalker' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Tatooine' })).toHaveAttribute(
      'href',
      '/planets/1',
    )
  })

  it('shows the other relation tabs on demand', async () => {
    const { user } = renderWithProviders(null, { route: '/films/1' })
    await user.click(await screen.findByRole('tab', { name: 'Planets (2)' }))
    const planets = await screen.findByRole('list', { name: 'Planets' })
    expect(await within(planets).findByRole('link', { name: 'Tatooine' })).toBeInTheDocument()
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('opens a deep link directly', async () => {
    renderWithProviders(null, { route: '/films/2' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'The Empire Strikes Back' }),
    ).toBeInTheDocument()
  })

  it('pauses the opening crawl', async () => {
    const { user } = renderWithProviders(null, { route: '/films/1' })
    await user.click(await screen.findByRole('button', { name: 'Pause crawl' }))
    expect(screen.getByRole('button', { name: 'Play crawl' })).toBeInTheDocument()
  })

  it('keeps the other characters when one fails to load', async () => {
    // Override one route for this test only (setup.js resets handlers afterwards).
    server.use(http.get(swapiUrl('/people/2'), () => new HttpResponse(null, { status: 404 })))
    renderWithProviders(null, { route: '/films/1' })
    const characters = await screen.findByRole('list', { name: 'Characters' })
    expect(
      await within(characters).findByRole('button', { name: 'Luke Skywalker' }),
    ).toBeInTheDocument()
    expect(await within(characters).findByText("Couldn't load this character.")).toBeInTheDocument()
    expect(within(characters).getByRole('button', { name: 'R2-D2' })).toBeInTheDocument()
  })

  it('never shows one film’s characters under another film’s title', async () => {
    // The next film answers slowly, leaving a window where stale data could show.
    server.use(
      http.get(swapiUrl('/films/3'), async () => {
        await delay(100)
        return HttpResponse.json(films.find((f) => f.episode_id === 6))
      }),
    )
    const { user } = renderWithProviders(
      <>
        <Link to="/films/3">Jump to film 3</Link>
        <AppLayout />
      </>,
      { route: '/films/4' },
    )
    await screen.findByRole('heading', { level: 1, name: 'The Phantom Menace' })
    expect(screen.getByRole('tab', { name: 'Characters (2)' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Jump to film 3' }))
    // While film 3 loads, nothing from film 4 remains on screen.
    expect(screen.queryByRole('heading', { name: 'The Phantom Menace' })).toBeNull()
    expect(screen.queryByRole('tab', { name: 'Characters (2)' })).toBeNull()

    await screen.findByRole('heading', { level: 1, name: 'Return of the Jedi' })
    expect(screen.getByRole('tab', { name: 'Characters (5)' })).toBeInTheDocument()
  })
})
