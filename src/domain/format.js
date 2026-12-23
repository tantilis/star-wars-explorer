// Turns SWAPI's raw strings into readable text. SWAPI sends numbers as
// strings and uses placeholders like "unknown" or "n/a"; nothing here may ever
// render as "NaN" or an empty cell.
//
// Layer: domain (pure functions, no React). Used by resources/registry.js to
// build each record's facts, and by film components for episode numbers.
// No dependencies; formatting uses the built-in Intl APIs (toLocaleString).

/** Placeholders SWAPI uses, mapped to how we display them. */
const PLACEHOLDERS = {
  unknown: 'Unknown',
  'n/a': 'N/A',
  none: 'None',
}

/** Shown when a value is missing entirely. */
export const EMPTY = '—'

/**
 * Format any text value: placeholders get readable casing, blanks become a dash.
 * @param {string | null | undefined} raw value as SWAPI sent it
 * @returns {string} display text; other text is returned unchanged
 */
export function formatValue(raw) {
  if (raw == null || raw.trim() === '') return EMPTY
  return PLACEHOLDERS[raw.trim().toLowerCase()] ?? raw
}

/** Accepts "77", "12.5" and "1,000"; anything else (ranges, words) is not a number. */
const NUMERIC = /^-?\d[\d,]*(\.\d+)?$/

/**
 * Format a numeric string with digit grouping and an optional unit:
 * "200000" -> "200,000", "77" + "kg" -> "77 kg". Non-numeric input
 * ("unknown", "30-165") falls back to formatValue and gets no unit.
 * @param {string} raw numeric text as SWAPI sent it
 * @param {string} [unit] appended after a space, only to real numbers
 * @returns {string}
 */
export function formatNumber(raw, unit) {
  const text = raw.trim()
  if (!NUMERIC.test(text)) return formatValue(raw)
  // Strip SWAPI's own commas, then let Intl re-group the digits consistently.
  const value = Number(text.replaceAll(',', ''))
  // Keep as many decimals as SWAPI sent ("12.5" stays "12.5"), never invent more.
  const decimals = text.split('.')[1]?.length ?? 0
  const formatted = value.toLocaleString('en-US', { maximumFractionDigits: decimals })
  return unit ? `${formatted} ${unit}` : formatted
}

/**
 * "1977-05-25" -> "May 25, 1977". A date-only ISO string is parsed as UTC
 * midnight, so it is also formatted in UTC; in local time it would show the
 * previous day west of Greenwich.
 * @param {string} iso
 * @returns {string} the formatted date, or formatValue(iso) if it isn't a date
 */
export function formatDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return formatValue(iso)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

// Numeral values from largest to smallest, including the subtractive pairs (IX, IV).
/** @type {Array<[number, string]>} value and numeral, largest first */
const ROMAN = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

/**
 * Episode numbers as Roman numerals (enough for the saga's 1–39).
 * Greedy: repeatedly take the largest numeral that still fits.
 * @param {number} n
 * @returns {string} e.g. 4 -> "IV"
 */
export function toRoman(n) {
  let rest = n
  let out = ''
  for (const [value, numeral] of ROMAN) {
    while (rest >= value) {
      out += numeral
      rest -= value
    }
  }
  return out
}

/**
 * ["a", "b", "c"] -> "a, b and c"; [] -> "None".
 * @param {string[]} items
 * @returns {string}
 */
export function formatList(items) {
  if (items.length === 0) return 'None'
  if (items.length === 1) return items[0]
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}
