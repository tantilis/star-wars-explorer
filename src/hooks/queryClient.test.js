import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/errors'
import { defaultQueryOptions } from './queryClient'

const retry = defaultQueryOptions.retry

describe('defaultQueryOptions.retry', () => {
  it('retries transient failures up to twice', () => {
    const offline = new ApiError('network', 'u')
    expect(retry(0, offline)).toBe(true)
    expect(retry(1, offline)).toBe(true)
    expect(retry(2, offline)).toBe(false)
  })

  it('retries server errors', () => {
    expect(retry(0, new ApiError('http', 'u', 503))).toBe(true)
  })

  it('never retries a 404', () => {
    expect(retry(0, new ApiError('http', 'u', 404))).toBe(false)
  })

  it('never retries unexpected errors', () => {
    expect(retry(0, new Error('bug'))).toBe(false)
  })
})

describe('defaultQueryOptions caching', () => {
  it('treats SWAPI data as never stale and keeps it for 30 minutes', () => {
    expect(defaultQueryOptions.staleTime).toBe(Infinity)
    expect(defaultQueryOptions.gcTime).toBe(30 * 60 * 1000)
  })
})
