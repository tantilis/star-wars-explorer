// Integration tests for keyboard focus after Retry (WCAG 2.4.3 Focus Order):
// a Retry button disappears once its data arrives, and focus must then land
// somewhere sensible, never on <body> (which sends keyboard users back to the
// top of the page). The whole app is rendered; MSW answers fetch, failing the
// first request and succeeding on the retry.
import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { films, fixture } from '../fixtures'
import { server } from '../msw/server'
import { collectionWithout, swapiUrl } from '../msw/handlers'
import { renderWithProviders } from '../renderWithProviders'

/** An MSW handler that fails the first request with a 500, then returns `body`. */
function failOnce(path, body) {
  let failed = false
  return http.get(swapiUrl(path), () => {
    if (failed) return HttpResponse.json(body)
    failed = true
    return new HttpResponse(null, { status: 500 })
  })
}

// Page-level "Try again": focus goes to the page heading and stays there once the data shows.
describe('Try again on a page', () => {
  it('films list: focus lands on the heading, not the page body', async () => {
    server.use(failOnce('/films', films))
    const { user } = renderWithProviders(null)
    const tryAgain = await within(await screen.findByRole('alert')).findByRole('button', {
      name: 'Try again',
    })
    tryAgain.focus()
    await user.keyboard('{Enter}')

    await screen.findByRole('list', { name: 'Films' })
    expect(screen.getByRole('heading', { level: 1, name: 'The films' })).toHaveFocus()
  })

  it('film page: focus lands on the film heading once it loads', async () => {
    server.use(failOnce('/films/1', films[0]))
    const { user } = renderWithProviders(null, { route: '/films/1' })
    const tryAgain = await within(await screen.findByRole('alert')).findByRole('button', {
      name: 'Try again',
    })
    tryAgain.focus()
    await user.keyboard('{Enter}')

    const heading = await screen.findByRole('heading', { level: 1, name: 'A New Hope' })
    await waitFor(() => expect(heading).toHaveFocus())
  })
})

// Inline retry in a related list: focus moves to the item that loaded.
describe('Retry on one related item', () => {
  it('focus lands on the character that loaded', async () => {
    // C-3PO is missing from the collection, so he is requested on his own, and that fails once.
    server.use(collectionWithout('people', '2'), failOnce('/people/2', fixture('people', '2')))
    const { user } = renderWithProviders(null, { route: '/films/1' })
    const retry = await screen.findByRole('button', { name: 'Retry loading character' })
    retry.focus()
    await user.keyboard('{Enter}')

    const threepio = await screen.findByRole('button', { name: 'C-3PO' })
    await waitFor(() => expect(threepio).toHaveFocus())
  })
})
