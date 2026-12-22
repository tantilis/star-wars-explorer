// The films list. Order is decided by the caller (sorting is domain logic).
import type { Film } from '@/domain/types'
import { FilmCard } from './FilmCard'

export function FilmGrid({ films }: { films: Film[] }) {
  return (
    <ul aria-label="Films" className="grid gap-4 md:grid-cols-2">
      {films.map((film) => (
        <FilmCard key={film.url} film={film} />
      ))}
    </ul>
  )
}
