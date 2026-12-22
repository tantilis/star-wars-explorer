// Unit tests for the query defaults (hooks layer). No API involved: the retry
// function is called directly with hand-made errors.
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/errors'
import { defaultQueryOptions } from './queryClient'

const retry = defaultQueryOptions.retry

// Only transient ApiErrors are retried, and at most twice.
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

  it('never retries a timeout (the user has already waited the full timeout)', () => {
    expect(retry(0, new ApiError('timeout', 'u'))).toBe(false)
  })

  it('never retries a 404', () => {
    expect(retry(0, new ApiError('http', 'u', 404))).toBe(false)
  })

  it('never retries unexpected errors', () => {
    expect(retry(0, new Error('bug'))).toBe(false)
  })
})

// SWAPI data is cached for the session and released after 30 idle minutes.
describe('defaultQueryOptions caching', () => {
  it('treats SWAPI data as never stale and keeps it for 30 minutes', () => {
    expect(defaultQueryOptions.staleTime).toBe(Infinity)
    expect(defaultQueryOptions.gcTime).toBe(30 * 60 * 1000)
  })
})
