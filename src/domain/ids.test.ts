import { describe, expect, it } from 'vitest'
import { idFromUrl, isResourceKind, kindFromUrl } from './ids'

describe('idFromUrl', () => {
  it('reads the id from a URL with a trailing slash', () => {
    expect(idFromUrl('https://swapi.info/api/people/1/')).toBe('1')
  })

  it('reads the id from a URL without a trailing slash', () => {
    expect(idFromUrl('https://swapi.info/api/people/12')).toBe('12')
  })
})

describe('kindFromUrl', () => {
  it('reads a known kind', () => {
    expect(kindFromUrl('https://swapi.info/api/starships/9')).toBe('starships')
  })

  it('returns null when the URL has no known kind', () => {
    expect(kindFromUrl('https://x/y')).toBeNull()
  })
})

describe('isResourceKind', () => {
  it('accepts the six SWAPI kinds and rejects anything else', () => {
    expect(isResourceKind('species')).toBe(true)
    expect(isResourceKind('wookiees')).toBe(false)
  })
})
