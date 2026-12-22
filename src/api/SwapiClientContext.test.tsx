import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createHttpSwapiClient } from './httpSwapiClient'
import { SwapiClientProvider, useSwapiClient } from './SwapiClientContext'

describe('SwapiClientContext', () => {
  it('provides the injected client', () => {
    const client = createHttpSwapiClient({ baseUrl: 'https://mirror.example/api' })
    const wrapper = ({ children }: { children: ReactNode }) => (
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
