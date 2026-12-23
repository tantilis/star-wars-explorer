// Integration tests for the app/ layer's failure paths: the not-found route,
// id validation in pages/ before any request, and the ErrorBoundary. The whole
// app is rendered (renderWithProviders) with MSW answering fetch.
import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { axeViolations } from '../axe'
import { renderWithProviders } from '../renderWithProviders'

// Bad URLs land on the not-found page (malformed ids without any request), and a render crash is contained.
describe('Not found and errors', () => {
  // it.each runs the same test once per route; "%s" puts the route in the test name.
  it.each(['/films/99', '/people/0', '/films/abc', '/wookiees/1', '/no/such/page/here'])(
    '%s shows the not-found page',
    async (route) => {
      renderWithProviders(null, { route })
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Not found' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Browse the films' })).toHaveAttribute('href', '/')
      expect(document.title).toBe('Not found — Star Wars Explorer')
      expect(await axeViolations(document, { page: true })).toEqual([])
    },
  )

  it('does not request a malformed id', async () => {
    // Watch fetch: a non-numeric id must be rejected by the page, before any request.
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderWithProviders(null, { route: '/films/abc' })
    await screen.findByRole('heading', { level: 1, name: 'Not found' })
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('catches a rendering error and offers a reload', async () => {
    // React logs caught render errors to the console; silence that expected noise.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    /** A component that always fails to render. @returns {import('react').ReactNode} */
    function Boom() {
      throw new Error('boom')
    }
    renderWithProviders(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    vi.restoreAllMocks()
  })
})
