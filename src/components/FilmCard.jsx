// One film in the films list: a large episode numeral, the title (the link),
// director and release year, and a favorite star.
import { Link } from 'react-router'
import { formatValue, toRoman } from '@/domain/format'
import { idFromUrl } from '@/domain/ids'
import { getDefinition } from '@/resources/registry'
import { FavoriteToggle } from './FavoriteToggle'

/** "1977-05-25" → "1977"; anything else (e.g. "unknown") is formatted as-is. */
function releaseYear(date) {
  return /^\d{4}-/.test(date) ? date.slice(0, 4) : formatValue(date)
}

/** @param {{ film: import('@/domain/types').Film }} props */
export function FilmCard({ film }) {
  const films = getDefinition('films')
  const episode = toRoman(film.episode_id)
  return (
    // The title link is stretched over the whole card (after:inset-0), so the
    // card is one big target while screen readers hear just the title.
    <li className="group relative flex min-w-0 gap-3 rounded-lg border bg-card/80 p-4 sm:gap-5 sm:p-5 transition-colors focus-within:border-gold hover:border-gold">
      <span
        aria-hidden="true"
        className="w-12 shrink-0 font-heading text-4xl sm:w-20 sm:text-6xl leading-none font-black text-transparent [-webkit-text-stroke:1.5px_var(--gold)] [font-stretch:75%]"
      >
        {episode}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">Episode {episode}</p>
        <h2 className="mt-1 font-heading text-xl leading-tight break-words sm:text-2xl font-bold [font-stretch:110%]">
          <Link
            to={films.path(idFromUrl(film.url))}
            className="after:absolute after:inset-0 after:rounded-lg"
          >
            {film.title}
          </Link>
        </h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
          <dt className="text-muted-foreground">Director</dt>
          <dd>{formatValue(film.director)}</dd>
          <dt className="text-muted-foreground">Released</dt>
          <dd>{releaseYear(film.release_date)}</dd>
        </dl>
      </div>
      <FavoriteToggle
        favorite={{ url: film.url, kind: 'films', name: film.title }}
        className="-mt-2 -mr-2"
      />
    </li>
  )
}
