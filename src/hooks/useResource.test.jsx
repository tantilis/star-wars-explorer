// Tests for the useResource hook (hooks layer), rendered with renderHook.
// The API is faked with a FakeSwapiClient (in-memory fixtures) injected through
// context by hookWrapper, which also gives each test a fresh QueryClient with
// retries off. client.calls records each request so tests can count them.
import { useQueryClient } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeSwapiClient } from '../../test/fakeSwapiClient'
import { hookWrapper } from '../../test/hookWrapper'
import { queryKeys } from './queryKeys'
import { useFilms } from './useFilms'
import { useResource } from './useResource'

// Loading by kind and id, request de-duplication, not-found, and the disabled state.
describe('useResource', () => {
  it('loads one record by kind and id', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResource('people', '1'), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.data?.name).toBe('Luke Skywalker'))
  })

  it('fetches a record once however many components ask for it', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => [useResource('people', '1'), useResource('people', '1')], {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current[1].data?.name).toBe('Luke Skywalker'))
    expect(client.calls).toEqual(['people/1'])
  })

  it('takes a film from the already-loaded films list, without a request', async () => {
    const client = new FakeSwapiClient()
    // Like going from the list to a film page: the list loads first, then the record is asked for.
    const { result } = renderHook(
      () => {
        const { films } = useFilms()
        return useResource('films', films ? '1' : undefined)
      },
      { wrapper: hookWrapper(client) },
    )
    await waitFor(() => expect(result.current.data?.title).toBe('A New Hope'))
    expect(client.calls).toEqual(['films'])
  })

  it('takes a record from a cached collection even after its own entry was dropped', async () => {
    const client = new FakeSwapiClient()
    const wrapper = hookWrapper(client)
    // The films list stays in use (as on the home page) ...
    const list = renderHook(
      () => {
        const { films } = useFilms()
        return { films, queryClient: useQueryClient() }
      },
      { wrapper },
    )
    await waitFor(() => expect(list.result.current.films).toHaveLength(6))
    // ... while the unused per-film entry is dropped (gcTime, 30 idle minutes).
    list.result.current.queryClient.removeQueries({ queryKey: queryKeys.resource('films', '1') })

    const { result } = renderHook(() => useResource('films', '1'), { wrapper })
    expect(result.current.data?.title).toBe('A New Hope')
    expect(client.calls).toEqual(['films'])
  })

  it('reports a missing record as a not-found error', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResource('films', '99'), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.error?.isNotFound).toBe(true))
  })

  it('does nothing without an id', () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResource('people', undefined), {
      wrapper: hookWrapper(client),
    })
    expect(result.current.isLoading).toBe(false)
    expect(client.calls).toEqual([])
  })
})
