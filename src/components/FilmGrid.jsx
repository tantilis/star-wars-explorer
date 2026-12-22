// The films list. Order is decided by the caller (sorting is domain logic).
//
// Layer: components (presentational). Rendered by FilmsPage with the already
// filtered and sorted films; renders one FilmCard per film.

import { FilmCard } from './FilmCard'

/**
 * A labelled list ("Films") of film cards, in the order given.
 * @param {{ films: import('@/domain/types').Film[] }} props
 */
export function FilmGrid({ films }) {
  return (
    <ul aria-label="Films" className="grid gap-4 md:grid-cols-2">
      {/* key: a stable, unique id per item (the SWAPI URL) so React can match
          cards between renders when the order changes (Angular's trackBy). */}
      {films.map((film) => (
        <FilmCard key={film.url} film={film} />
      ))}
    </ul>
  )
}
