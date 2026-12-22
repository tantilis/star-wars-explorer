import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { axeViolations } from '../axe'
import { renderWithProviders } from '../renderWithProviders'

describe('Not found and errors', () => {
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
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderWithProviders(null, { route: '/films/abc' })
    await screen.findByRole('heading', { level: 1, name: 'Not found' })
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('catches a rendering error and offers a reload', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function Boom(): never {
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
