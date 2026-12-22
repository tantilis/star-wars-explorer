// Unit tests for reading kind and id out of SWAPI URLs (domain layer, pure
// functions). No API involved; inputs are literal URLs.
import { describe, expect, it } from 'vitest'
import { idFromUrl, isResourceKind, kindFromUrl } from './ids'

// The id is the last path segment, with or without a trailing slash.
describe('idFromUrl', () => {
  it('reads the id from a URL with a trailing slash', () => {
    expect(idFromUrl('https://swapi.info/api/people/1/')).toBe('1')
  })

  it('reads the id from a URL without a trailing slash', () => {
    expect(idFromUrl('https://swapi.info/api/people/12')).toBe('12')
  })
})

// Only the six known kinds are recognised.
describe('kindFromUrl', () => {
  it('reads a known kind', () => {
    expect(kindFromUrl('https://swapi.info/api/starships/9')).toBe('starships')
  })

  it('returns null when the URL has no known kind', () => {
    expect(kindFromUrl('https://x/y')).toBeNull()
  })
})

// The allowlist check used for route params.
describe('isResourceKind', () => {
  it('accepts the six SWAPI kinds and rejects anything else', () => {
    expect(isResourceKind('species')).toBe(true)
    expect(isResourceKind('wookiees')).toBe(false)
  })
})
