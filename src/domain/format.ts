// Turns SWAPI's raw strings into readable text. SWAPI sends numbers as
// strings and uses placeholders like "unknown" or "n/a"; nothing here may ever
// render as "NaN" or an empty cell.

/** Placeholders SWAPI uses, mapped to how we display them. */
const PLACEHOLDERS: Record<string, string> = {
  unknown: 'Unknown',
  'n/a': 'N/A',
  none: 'None',
}

/** Shown when a value is missing entirely. */
export const EMPTY = '—'

/** Format any text value: placeholders get readable casing, blanks become a dash. */
export function formatValue(raw: string | null | undefined): string {
  if (raw == null || raw.trim() === '') return EMPTY
  return PLACEHOLDERS[raw.trim().toLowerCase()] ?? raw
}

/** Accepts "77", "12.5" and "1,000"; anything else (ranges, words) is not a number. */
const NUMERIC = /^-?\d[\d,]*(\.\d+)?$/

/**
 * Format a numeric string with digit grouping and an optional unit:
 * "200000" -> "200,000", "77" + "kg" -> "77 kg". Non-numeric input
 * ("unknown", "30-165") falls back to formatValue and gets no unit.
 */
export function formatNumber(raw: string, unit?: string): string {
  const text = raw.trim()
  if (!NUMERIC.test(text)) return formatValue(raw)
  const value = Number(text.replaceAll(',', ''))
  const decimals = text.split('.')[1]?.length ?? 0
  const formatted = value.toLocaleString('en-US', { maximumFractionDigits: decimals })
  return unit ? `${formatted} ${unit}` : formatted
}

/** "1977-05-25" -> "May 25, 1977". Uses UTC so the day never shifts by time zone. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return formatValue(iso)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

const ROMAN: [number, string][] = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

/** Episode numbers as Roman numerals (enough for the saga's 1–39). */
export function toRoman(n: number): string {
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

/** ["a", "b", "c"] -> "a, b and c"; [] -> "None". */
export function formatList(items: string[]): string {
  if (items.length === 0) return 'None'
  if (items.length === 1) return items[0]
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}
