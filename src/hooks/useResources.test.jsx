// Tests for the useResources hook (hooks layer), rendered with renderHook.
// The API is faked with a FakeSwapiClient (in-memory fixtures) injected through
// context by hookWrapper, which also gives each test a fresh QueryClient with
// retries off. client.calls records each request so tests can count them:
// "people" is the whole collection (getAll), "people/1" one record.
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/errors'
import { FakeSwapiClient } from '../../test/fakeSwapiClient'
import { hookWrapper } from '../../test/hookWrapper'
import { useFilms } from './useFilms'
import { useResource } from './useResource'
import { useResources } from './useResources'

const luke = 'https://swapi.info/api/people/1'
const threepio = 'https://swapi.info/api/people/2'
const artoo = 'https://swapi.info/api/people/3'

// One collection request per kind, records seeded from it, and a request of its
// own for any record the collection didn't deliver.
describe('useResources', () => {
  it('loads every linked record, in order, with one collection request', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResources('people', [threepio, luke, artoo]), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items.map((i) => i.data)).toMatchObject([
      { name: 'C-3PO' },
      { name: 'Luke Skywalker' },
      { name: 'R2-D2' },
    ])
    expect(result.current.items.map((i) => i.url)).toEqual([threepio, luke, artoo])
    expect(client.calls).toEqual(['people'])
  })

  it('seeds each record, so opening one later makes no request', async () => {
    const client = new FakeSwapiClient()
    const wrapper = hookWrapper(client)
    const list = renderHook(() => useResources('people', [luke, threepio]), { wrapper })
    await waitFor(() => expect(list.result.current.isLoading).toBe(false))

    const one = renderHook(() => useResource('people', '2'), { wrapper })
    expect(one.result.current.data).toMatchObject({ name: 'C-3PO' })
    expect(client.calls).toEqual(['people'])
  })

  it('requests a record the collection left out on its own', async () => {
    const client = new FakeSwapiClient()
    client.leftOut.add('people/2')
    const { result } = renderHook(() => useResources('people', [luke, threepio, artoo]), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items[1].data).toMatchObject({ name: 'C-3PO' })
    expect(client.calls).toEqual(['people', 'people/2'])
  })

  it('keeps the others when a left-out record fails, with an error on that item only', async () => {
    const client = new FakeSwapiClient()
    client.leftOut.add('people/2')
    client.failures.set('people/2', new ApiError('timeout', threepio))
    const { result } = renderHook(() => useResources('people', [luke, threepio, artoo]), {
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
    expect(client.calls).toEqual(['people', 'people/2', 'people/2'])
  })

  it('falls back to one request per record when the collection fails', async () => {
    const client = new FakeSwapiClient()
    client.failures.set('people', new ApiError('http', 'people', 500))
    const { result } = renderHook(() => useResources('people', [luke, threepio]), {
      wrapper: hookWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items.map((i) => i.data)).toMatchObject([
      { name: 'Luke Skywalker' },
      { name: 'C-3PO' },
    ])
    expect(client.calls).toEqual(['people', 'people/1', 'people/2'])
  })

  it('waits for the collection before requesting any record on its own', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResources('people', [luke, threepio]), {
      wrapper: hookWrapper(client),
    })
    expect(result.current.items.every((i) => i.isLoading)).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(client.calls).not.toContain('people/1')
  })

  it('requests a single uncached record on its own, not the whole collection', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(
      () => useResources('planets', ['https://swapi.info/api/planets/1']),
      {
        wrapper: hookWrapper(client),
      },
    )
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items[0].data).toMatchObject({ name: 'Tatooine' })
    expect(client.calls).toEqual(['planets/1'])
  })

  it('needs no request for records that are already cached', async () => {
    const client = new FakeSwapiClient()
    const wrapper = hookWrapper(client)
    const first = renderHook(() => useResources('people', [luke, threepio]), { wrapper })
    await waitFor(() => expect(first.result.current.isLoading).toBe(false))
    const second = renderHook(() => useResources('people', [threepio, luke]), { wrapper })
    expect(second.result.current.items.map((i) => i.data)).toMatchObject([
      { name: 'C-3PO' },
      { name: 'Luke Skywalker' },
    ])
    expect(client.calls).toEqual(['people'])
  })

  it('takes films from the films list, the collection the home page loads', async () => {
    const client = new FakeSwapiClient()
    const films = ['https://swapi.info/api/films/1', 'https://swapi.info/api/films/2']
    // Both hooks on one screen, as on a page that shows the list and a film relation.
    const { result } = renderHook(
      () => {
        useFilms()
        return useResources('films', films)
      },
      { wrapper: hookWrapper(client) },
    )
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items.map((i) => i.data)).toMatchObject([
      { title: 'A New Hope' },
      { title: 'The Empire Strikes Back' },
    ])
    expect(client.calls).toEqual(['films'])
  })

  it('marks a link that is not a record of the kind as not found, without a request', async () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(
      () =>
        useResources('people', [
          'https://swapi.info/api/wookiees/1',
          'https://swapi.info/api/planets/1',
        ]),
      { wrapper: hookWrapper(client) },
    )
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items.map((i) => i.error?.isNotFound)).toEqual([true, true])
    expect(client.calls).toEqual([])
  })

  it('returns nothing for no links', () => {
    const client = new FakeSwapiClient()
    const { result } = renderHook(() => useResources('people', []), {
      wrapper: hookWrapper(client),
    })
    expect(result.current.items).toEqual([])
    expect(result.current.isLoading).toBe(false)
    expect(client.calls).toEqual([])
  })
})
