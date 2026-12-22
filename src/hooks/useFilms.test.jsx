// Tests for the useFilms hook (hooks layer), rendered with renderHook.
// The API is faked with a FakeSwapiClient (in-memory fixtures) injected through
// context by hookWrapper, which also gives each test a fresh QueryClient with
// retries off. client.calls records each request so tests can count them.
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/errors'
import { FakeSwapiClient } from '../../test/fakeSwapiClient'
import { hookWrapper } from '../../test/hookWrapper'
import { useFilms } from './useFilms'

// Loading, error and retry states as a page sees them.
describe('useFilms', () => {
  it('loads the films from the injected client', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useFilms(), { wrapper: hookWrapper(client) })

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.films).toHaveLength(6))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('surfaces an error, and retry() refetches and clears it', async () => {
    const client = new FakeSwapiClient()
    client.failures.set('films', new ApiError('network', 'films'))
    const { result } = renderHook(() => useFilms(), { wrapper: hookWrapper(client) })

    await waitFor(() => expect(result.current.error?.kind).toBe('network'))

    client.failures.clear()
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.films).toHaveLength(6))
    expect(result.current.error).toBeNull()
    expect(client.calls).toEqual(['films', 'films'])
  })
})
