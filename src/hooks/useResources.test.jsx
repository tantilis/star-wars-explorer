// Tests for the useResources hook (hooks layer), rendered with renderHook.
// The API is faked with a FakeSwapiClient (in-memory fixtures) injected through
// context by hookWrapper, which also gives each test a fresh QueryClient with
// retries off. client.calls records each request so tests can count them.
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/errors'
import { FakeSwapiClient } from '../../test/fakeSwapiClient'
import { hookWrapper } from '../../test/hookWrapper'
import { useResources } from './useResources'

const luke = 'https://swapi.info/api/people/1'
const threepio = 'https://swapi.info/api/people/2'
const artoo = 'https://swapi.info/api/people/3'

// Parallel loading in order, per-item failure and retry, cache sharing and invalid links.
describe('useResources', () => {
  it('loads every linked record, in order', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResources([luke, threepio]), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items.map((i) => i.data)).toMatchObject([
      { name: 'Luke Skywalker' },
      { name: 'C-3PO' },
    ])
    expect(result.current.items.map((i) => i.url)).toEqual([luke, threepio])
  })

  it('keeps the others when one record fails, with an error on that item only', async () => {
    const client = new FakeSwapiClient()
    client.failures.set('people/2', new ApiError('timeout', threepio))
    const { result } = renderHook(() => useResources([luke, threepio, artoo]), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    const [first, second, third] = result.current.items
    expect(first.data).toMatchObject({ name: 'Luke Skywalker' })
    expect(second.data).toBeUndefined()
    expect(second.error?.kind).toBe('timeout')
    expect(third.data).toMatchObject({ name: 'R2-D2' })
    expect(first.error).toBeNull()

    // Retrying the failed item fetches only that record.
    client.failures.clear()
    act(() => second.retry())
    await waitFor(() => expect(result.current.items[1].data).toMatchObject({ name: 'C-3PO' }))
    expect(client.calls.filter((c) => c === 'people/2')).toHaveLength(2)
    expect(client.calls.filter((c) => c === 'people/1')).toHaveLength(1)
  })

  it('shares the cache with useResources calls for the same records', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => [useResources([luke]), useResources([luke, threepio])], {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current[1].isLoading).toBe(false))
    expect(client.calls.sort()).toEqual(['people/1', 'people/2'])
  })

  it('marks a link that is not a SWAPI record as not found, without a request', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResources(['https://swapi.info/api/wookiees/1']), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.items[0].error?.isNotFound).toBe(true))
    expect(client.calls).toEqual([])
  })

  it('returns nothing for no links', () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResources([]), { wrapper: hookWrapper(client) })
    expect(result.current.items).toEqual([])
    expect(result.current.isLoading).toBe(false)
  })
})
