// Integration tests for a bad connection, through the whole app: a slow or
// failing API (automatic retries with a visible "Still trying…") and being
// offline (a clear message, then automatic recovery). MSW answers fetch at the
// network level; offline is simulated with TanStack Query's onlineManager,
// which is what pauses queries in the browser when the connection drops.
import { QueryClient, onlineManager } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { defaultQueryOptions } from '@/hooks/queryClient'
import { films } from '../fixtures'
import { server } from '../msw/server'
import { swapiUrl } from '../msw/handlers'
import { renderWithProviders } from '../renderWithProviders'

const filmCount = () =>
  within(screen.getByRole('list', { name: 'Films' })).getAllByRole('listitem').length

// While a failed request is retried automatically, the page says so instead of a silent skeleton.
describe('retrying', () => {
  it('shows "Still trying…" while a failed request is retried, then the data', async () => {
    let attempts = 0
    server.use(
      http.get(swapiUrl('/films'), async () => {
        attempts += 1
        if (attempts === 1) return new HttpResponse(null, { status: 503 })
        await delay(300) // the retry is slow, so the notice can be seen
        return HttpResponse.json(films)
      }),
    )
    // The app's real retry rule, with a short pause between attempts.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { ...defaultQueryOptions, retryDelay: 10 } },
    })
    renderWithProviders(null, { queryClient })

    expect(await screen.findByText(/Still trying/)).toBeInTheDocument()
    await waitFor(() => expect(filmCount()).toBe(6))
    expect(screen.queryByText(/Still trying/)).toBeNull()
  })
})

// Offline: queries pause; the app says why and carries on when the connection is back.
describe('offline', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('explains that the app is offline, then loads when back online', async () => {
    onlineManager.setOnline(false)
    renderWithProviders(null)

    const notice = await screen.findByText(/You're offline/)
    expect(notice.closest('[aria-live="polite"]')).not.toBeNull() // announced politely
    expect(screen.queryByRole('list', { name: 'Films' })).toBeNull()

    onlineManager.setOnline(true)
    await waitFor(() => expect(filmCount()).toBe(6))
    expect(screen.queryByText(/You're offline/)).toBeNull()
  })
})
