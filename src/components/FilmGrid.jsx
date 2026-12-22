// The films list. Order is decided by the caller (sorting is domain logic).

import { FilmCard } from './FilmCard'

/** @param {{ films: import('@/domain/types').Film[] }} props */
export function FilmGrid({ films }) {
  return (
    <ul aria-label="Films" className="grid gap-4 md:grid-cols-2">
      {films.map((film) => (
        <FilmCard key={film.url} film={film} />
      ))}
    </ul>
  )
}
