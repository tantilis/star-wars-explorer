// UI test for the root error boundary in App.jsx: an error thrown above the
// per-page boundaries (in the layout, the shell or a provider) must still show
// an accessible message with a Reload button, never a blank page. The layout
// is replaced by one that throws, since nothing in the real app does.
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../../test/axe'
import { createFakeTelemetry } from '../../test/fakeTelemetry'
import App from './App'

vi.mock('./routes', () => ({
  AppLayout: () => {
    throw new Error('layout failed')
  },
}))

describe('App root error boundary', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows a full-page error with a Reload button when the layout itself throws', async () => {
    // React logs caught render errors to the console; silence that expected noise.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { container } = render(<App />)

    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    expect(await axeViolations(container, { page: true })).toEqual([])
  })

  it('reports the crash to telemetry, although it is outside the providers', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const telemetry = createFakeTelemetry()
    render(<App telemetry={telemetry} />)
    const reported = telemetry.calls.filter((call) => call.type === 'exception')
    expect(reported).toHaveLength(1)
    expect(reported[0].args[0]).toMatchObject({ message: 'layout failed' })
    expect(reported[0].args[1]).toEqual({ source: 'render' })
  })

  it('still shows the fallback when telemetry itself fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken = {
      ...createFakeTelemetry(),
      trackException: () => {
        throw new Error('telemetry down')
      },
    }
    render(<App telemetry={broken} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })
})
