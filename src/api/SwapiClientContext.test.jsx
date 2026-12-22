// Tests for injecting a SwapiClient through React context (api layer). No
// request is made: the HTTP client is only created and handed to the provider,
// then compared by identity.
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createHttpSwapiClient } from './httpSwapiClient'
import { SwapiClientProvider, useSwapiClient } from './SwapiClientContext'

// The hook returns exactly the client that was provided, and fails clearly without a provider.
describe('SwapiClientContext', () => {
  it('provides the injected client', () => {
    const client = createHttpSwapiClient({ baseUrl: 'https://mirror.example/api' })
    const wrapper = ({ children }) => (
      <SwapiClientProvider client={client}>{children}</SwapiClientProvider>
    )
    const { result } = renderHook(() => useSwapiClient(), { wrapper })
    expect(result.current).toBe(client)
  })

  it('throws a clear error outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useSwapiClient())).toThrow(
      'useSwapiClient must be used within SwapiClientProvider',
    )
  })
})
