import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeSwapiClient } from '../../test/fakeSwapiClient'
import { hookWrapper } from '../../test/hookWrapper'
import { useResource } from './useResource'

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
    const { result } = renderHook(
      () => [useResource('people', '1'), useResource('people', '1')] as const,
      { wrapper: hookWrapper(client) },
    )
    await waitFor(() => expect(result.current[1].data?.name).toBe('Luke Skywalker'))
    expect(client.calls).toEqual(['people/1'])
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
