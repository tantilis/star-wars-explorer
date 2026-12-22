// Unit tests for the telemetry factory and its three implementations
// (telemetry layer). No API involved: console.debug is spied on, and the
// Application Insights SDK is never loaded because no method is called on it.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTelemetry, TELEMETRY_METHODS } from './createTelemetry'

afterEach(() => vi.restoreAllMocks())

// Pins down which implementation each configuration gets, and that all of them satisfy the contract.
describe('createTelemetry', () => {
  it('logs to the console in development', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const telemetry = createTelemetry({ dev: true })
    expect(telemetry.name).toBe('console')
    telemetry.trackEvent('film_search', { sort: 'release' })
    expect(debug).toHaveBeenCalledWith('[telemetry] event', 'film_search', { sort: 'release' })
  })

  it('is silent in production without a connection string', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const telemetry = createTelemetry({ dev: false })
    expect(telemetry.name).toBe('silent')
    telemetry.trackPageView('Films', '/')
    expect(debug).not.toHaveBeenCalled()
  })

  it('uses Application Insights when a connection string is configured', () => {
    const telemetry = createTelemetry({
      dev: false,
      connectionString: 'InstrumentationKey=00000000-0000-0000-0000-000000000000',
    })
    expect(telemetry.name).toBe('applicationInsights')
  })

  it.each(['console', 'silent', 'applicationInsights'])(
    'the %s telemetry satisfies the Telemetry contract',
    (name) => {
      const telemetry = createTelemetry({
        dev: name === 'console',
        connectionString: name === 'applicationInsights' ? 'InstrumentationKey=x' : undefined,
      })
      expect(telemetry.name).toBe(name)
      for (const method of TELEMETRY_METHODS) expect(typeof telemetry[method]).toBe('function')
    },
  )
})
