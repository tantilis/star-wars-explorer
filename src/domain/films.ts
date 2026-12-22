// Pure helpers for the films list: sorting and the search box.
import type { Film } from './types'

/** "episode" = story order (I–VI); "release" = theatrical order (1977 first). */
export type FilmSort = 'episode' | 'release'

/** Returns a new sorted array; the input is left untouched. */
export function sortFilms(films: Film[], by: FilmSort): Film[] {
  const copy = [...films]
  return by === 'episode'
    ? copy.sort((a, b) => a.episode_id - b.episode_id)
    : copy.sort((a, b) => a.release_date.localeCompare(b.release_date)) // ISO dates sort as text
}

/** Case-insensitive search over title, director and producer. A blank query keeps everything. */
export function filterFilms(films: Film[], query: string): Film[] {
  const q = query.trim().toLowerCase()
  if (!q) return films
  return films.filter((f) =>
    [f.title, f.director, f.producer].some((field) => field.toLowerCase().includes(q)),
  )
}
