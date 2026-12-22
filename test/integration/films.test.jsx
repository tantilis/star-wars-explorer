// Integration tests for the films list (pages/FilmsPage): ordering, the search
// form and its validation, filters kept in the URL, loading and error states.
// The whole app is rendered; MSW answers fetch, and the error test overrides
// the films route with server.use.
import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppLayout } from '@/app/routes'
import { axeViolations } from '../axe'
import { server } from '../msw/server'
import { swapiUrl } from '../msw/handlers'
import { renderWithProviders } from '../renderWithProviders'

/** The film titles currently listed, in display order. */
const titles = () =>
  within(screen.getByRole('list', { name: 'Films' }))
    .getAllByRole('heading')
    .map((h) => h.textContent)

// The list shows the right films in the right order, and search state lives in the URL.
describe('Films page', () => {
  it('lists all six films in episode order', async () => {
    renderWithProviders(null)
    expect(await screen.findByRole('heading', { level: 1, name: 'The films' })).toBeInTheDocument()
    await screen.findByRole('list', { name: 'Films' })
    expect(titles()).toEqual([
      'The Phantom Menace',
      'Attack of the Clones',
      'Revenge of the Sith',
      'A New Hope',
      'The Empire Strikes Back',
      'Return of the Jedi',
    ])
    expect(screen.getByRole('status')).toHaveTextContent('6 films')
    expect(document.title).toBe('Films — Star Wars Explorer')
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('shows a loading state that is announced', async () => {
    renderWithProviders(null)
    expect(screen.getByRole('status')).toHaveTextContent('Loading films')
    expect(await axeViolations(document, { page: true })).toEqual([])
    await screen.findByRole('list', { name: 'Films' })
  })

  it('searches by title', async () => {
    const { user } = renderWithProviders(null)
    await screen.findByRole('list', { name: 'Films' })
    await user.type(screen.getByLabelText('Title, director or producer'), 'empire{Enter}')
    await waitFor(() => expect(titles()).toEqual(['The Empire Strikes Back']))
    expect(screen.getByRole('status')).toHaveTextContent('1 film matches')
  })

  it('explains an empty search', async () => {
    const { user } = renderWithProviders(null)
    await screen.findByRole('list', { name: 'Films' })
    await user.type(screen.getByLabelText('Title, director or producer'), 'zzz{Enter}')
    expect(await screen.findByText('No films match “zzz”')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('No films match')
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('keeps the same form after a search, with what was typed', async () => {
    const { user } = renderWithProviders(null)
    await screen.findByRole('list', { name: 'Films' })
    const form = screen.getByRole('form', { name: 'Search films' })
    await user.type(screen.getByLabelText('Title, director or producer'), 'empire{Enter}')
    await waitFor(() => expect(titles()).toEqual(['The Empire Strikes Back']))
    // Not remounted: the same element, still showing the search.
    expect(screen.getByRole('form', { name: 'Search films' })).toBe(form)
    expect(screen.getByLabelText('Title, director or producer')).toHaveValue('empire')
  })

  it('sorts by release date', async () => {
    const { user } = renderWithProviders(null)
    await screen.findByRole('list', { name: 'Films' })
    await user.selectOptions(screen.getByLabelText('Order'), 'release')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(titles()[0]).toBe('A New Hope'))
  })

  it('filters by a release-year range', async () => {
    const { user } = renderWithProviders(null)
    await screen.findByRole('list', { name: 'Films' })
    await user.type(screen.getByLabelText('Released from'), '1999')
    await user.type(screen.getByLabelText('Released to'), '2002')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(titles()).toEqual(['The Phantom Menace', 'Attack of the Clones']))
  })

  it('reads filters from the URL, so results can be shared', async () => {
    renderWithProviders(null, { route: '/?q=lucas&from=1999&sort=release' })
    await screen.findByRole('list', { name: 'Films' })
    expect(titles()).toEqual(['The Phantom Menace', 'Attack of the Clones', 'Revenge of the Sith'])
    expect(screen.getByLabelText('Title, director or producer')).toHaveValue('lucas')
    expect(screen.getByLabelText('Order')).toHaveValue('release')
  })

  it('ignores hand-edited parameters it cannot use', async () => {
    renderWithProviders(null, { route: '/?from=abc&foo=1' })
    await screen.findByRole('list', { name: 'Films' })
    expect(screen.getByRole('status')).toHaveTextContent('6 films')
    expect(screen.getByRole('status')).not.toHaveTextContent('match')
  })

  it('does not add a history entry when the search has not changed', async () => {
    // Shows location.key, which changes on every history entry; an unchanged key
    // after Search means no new entry was pushed.
    function HistoryLength() {
      return <output aria-label="history">{useLocation().key}</output>
    }
    const { user } = renderWithProviders(
      <>
        <AppLayout />
        <HistoryLength />
      </>,
      { route: '/?q=hope' },
    )
    await screen.findByRole('list', { name: 'Films' })
    const before = screen.getByLabelText('history').textContent
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByLabelText('history')).toHaveTextContent(before)
  })

  it('resets the filters', async () => {
    const { user } = renderWithProviders(null, { route: '/?q=hope' })
    await screen.findByRole('list', { name: 'Films' })
    expect(titles()).toEqual(['A New Hope'])
    await user.click(screen.getByRole('button', { name: 'Reset' }))
    await waitFor(() => expect(titles()).toHaveLength(6))
    expect(screen.getByLabelText('Title, director or producer')).toHaveValue('')
  })

  it('shows invalid years without searching', async () => {
    const { user } = renderWithProviders(null)
    await screen.findByRole('list', { name: 'Films' })
    await user.type(screen.getByLabelText('Released from'), '1900{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a year from 1977')
    expect(titles()).toHaveLength(6)
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('shows an error with a working retry when the API fails', async () => {
    server.use(http.get(swapiUrl('/films'), () => new HttpResponse(null, { status: 500 })))
    const { user } = renderWithProviders(null)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('The films could not be loaded')
    expect(await axeViolations(document, { page: true })).toEqual([])

    // Back to the working handlers, then the retry button should recover.
    server.resetHandlers()
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('list', { name: 'Films' })).toBeInTheDocument()
  })
})
