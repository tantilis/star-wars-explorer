// App-wide settings in one place, so callers never hard-code them.
export const config = {
  /** Live Star Wars API. Every page reads from here at runtime; nothing is bundled. */
  apiBaseUrl: 'https://swapi.info/api',
  /** Give up on a request after this long (the query layer may then retry). */
  requestTimeoutMs: 10_000,
} as const
