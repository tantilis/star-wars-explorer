// Integration tests for the telemetry/ layer: what the app reports through the
// Telemetry contract. A recording fake (createFakeTelemetry) is injected
// through AppProviders; MSW answers fetch, with server.use to force a failure.
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { createFakeTelemetry } from '../fakeTelemetry'
import { server } from '../msw/server'
import { swapiUrl } from '../msw/handlers'
import { renderWithProviders } from '../renderWithProviders'

// Page views, API and render errors, and user events are tracked, with no personal data.
describe('Telemetry', () => {
  it('tracks a page view for the first page and after each navigation', async () => {
    const telemetry = createFakeTelemetry()
    const { user } = renderWithProviders(null, { telemetry })
    await user.click(await screen.findByRole('link', { name: 'A New Hope' }))
    await screen.findByRole('heading', { level: 1, name: 'A New Hope' })
    expect(telemetry.of('pageView').map(([, path]) => path)).toEqual(['/', '/films/1'])
    // Named by route, not by document.title (which still reads "Loading…" at this point).
    expect(telemetry.of('pageView').map(([name]) => name)).toEqual(['/', '/films/:id'])
  })

  it('tracks a failed request as an exception with its URL and kind', async () => {
    server.use(http.get(swapiUrl('/films'), () => new HttpResponse(null, { status: 500 })))
    const telemetry = createFakeTelemetry()
    renderWithProviders(null, { telemetry })
    await screen.findByRole('alert')
    const [[error, props]] = telemetry.of('exception')
    expect(error).toMatchObject({ name: 'ApiError' })
    expect(props).toEqual({ source: 'api', kind: 'http', status: 500, url: swapiUrl('/films') })
  })

  it('tracks a rendering error caught by the error boundary', () => {
    // React logs caught render errors to the console; silence that expected noise.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const telemetry = createFakeTelemetry()
    /** A component that always fails to render. @returns {import('react').ReactNode} */
    function Boom() {
      throw new Error('boom')
    }
    renderWithProviders(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
      { telemetry },
    )
    expect(telemetry.of('exception')[0][1]).toEqual({ source: 'render' })
    vi.restoreAllMocks()
  })

  it('tracks favorites and searches as events, without the search text', async () => {
    const telemetry = createFakeTelemetry()
    const { user } = renderWithProviders(null, { telemetry })
    await user.click(await screen.findByRole('button', { name: 'Favorite A New Hope' }))
    await user.type(screen.getByLabelText('Title, director or producer'), 'hope{Enter}')
    expect(telemetry.of('event')).toEqual([
      ['favorite_toggled', { kind: 'films', added: true }],
      ['film_search', { hasText: true, hasYears: false, sort: 'episode' }],
    ])
  })
})
