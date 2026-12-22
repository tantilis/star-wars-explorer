import { describe, expect, it } from 'vitest'
import { formatDate, formatList, formatNumber, formatValue, toRoman } from './format'

describe('formatValue', () => {
  it.each([
    ['unknown', 'Unknown'],
    ['n/a', 'N/A'],
    ['none', 'None'],
    ['', '—'],
    [null, '—'],
    [undefined, '—'],
    ['blond', 'blond'],
  ])('formats %j as %j', (raw, expected) => {
    expect(formatValue(raw)).toBe(expected)
  })
})

describe('formatNumber', () => {
  it('keeps thousands separators and adds the unit', () => {
    expect(formatNumber('1,000', 'kg')).toBe('1,000 kg')
  })

  it('adds the unit to a plain number', () => {
    expect(formatNumber('77', 'kg')).toBe('77 kg')
  })

  it('groups large numbers', () => {
    expect(formatNumber('200000')).toBe('200,000')
  })

  it('keeps decimals', () => {
    expect(formatNumber('12.5', 'm')).toBe('12.5 m')
  })

  it('formats placeholders without a unit', () => {
    expect(formatNumber('unknown', 'kg')).toBe('Unknown')
  })

  it('passes ranges and other text through', () => {
    expect(formatNumber('30-165')).toBe('30-165')
  })
})

describe('formatDate', () => {
  it('formats an ISO date in US English, independent of time zone', () => {
    expect(formatDate('1977-05-25')).toBe('May 25, 1977')
  })

  it('falls back to the raw text for an unparseable date', () => {
    expect(formatDate('unknown')).toBe('Unknown')
  })
})

describe('toRoman', () => {
  it.each([
    [1, 'I'],
    [4, 'IV'],
    [6, 'VI'],
    [9, 'IX'],
  ])('converts %i to %s', (n, expected) => {
    expect(toRoman(n)).toBe(expected)
  })
})

describe('formatList', () => {
  it('says None for an empty list', () => {
    expect(formatList([])).toBe('None')
  })

  it('joins items with commas and "and"', () => {
    expect(formatList(['a', 'b', 'c'])).toBe('a, b and c')
  })

  it('returns a single item as-is', () => {
    expect(formatList(['a'])).toBe('a')
  })
})
