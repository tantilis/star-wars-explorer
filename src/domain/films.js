// Pure helpers for the films list: sorting and the search box.
//
// Layer: domain (pure functions, no React). Used by filmFilters.js, which the
// films page calls to filter and sort what it shows. No dependencies.

/**
 * "episode" = story order (I–VI); "release" = theatrical order (1977 first).
 * @typedef {'episode' | 'release'} FilmSort
 */

/**
 * Sort films by episode number or by release date.
 * Returns a new sorted array; the input is left untouched (Array.sort sorts in
 * place, so it works on a copy). Callers can pass React state or cached query
 * data, which must never be mutated.
 * @param {import('./types').Film[]} films
 * @param {FilmSort} by
 * @returns {import('./types').Film[]}
 */
export function sortFilms(films, by) {
  const copy = [...films]
  return by === 'episode'
    ? copy.sort((a, b) => a.episode_id - b.episode_id)
    : copy.sort((a, b) => a.release_date.localeCompare(b.release_date)) // ISO dates sort as text
}

/**
 * Case-insensitive search over title, director and producer (substring match).
 * A blank query keeps everything and returns the same array.
 * @param {import('./types').Film[]} films
 * @param {string} query raw search text; surrounding spaces are ignored
 * @returns {import('./types').Film[]}
 */
export function filterFilms(films, query) {
  const q = query.trim().toLowerCase()
  if (!q) return films
  return films.filter((f) =>
    [f.title, f.director, f.producer].some((field) => field.toLowerCase().includes(q)),
  )
}
