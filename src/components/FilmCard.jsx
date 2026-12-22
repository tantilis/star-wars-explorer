// One film in the films list: a large episode numeral, the title (the link),
// director and release year, and a favorite star.
//
// Layer: components (presentational). Rendered by FilmGrid, one per film; it
// renders an <li>, so it must sit inside a list. The link target comes from the
// resource registry, so routes are defined in one place.
import { Link } from 'react-router'
import { formatValue, toRoman } from '@/domain/format'
import { idFromUrl } from '@/domain/ids'
import { getDefinition } from '@/resources/registry'
import { FavoriteToggle } from './FavoriteToggle'

/**
 * "1977-05-25" → "1977"; anything else (e.g. "unknown") is formatted as-is.
 * @param {string} date
 * @returns {string}
 */
function releaseYear(date) {
  return /^\d{4}-/.test(date) ? date.slice(0, 4) : formatValue(date)
}

/**
 * One film card (an <li>).
 * @param {{ film: import('@/domain/types').Film }} props
 */
export function FilmCard({ film }) {
  const films = getDefinition('films')
  const episode = toRoman(film.episode_id)
  return (
    // The title link is stretched over the whole card (after:inset-0), so the
    // card is one big target while screen readers hear just the title.
    <li className="group relative flex min-w-0 gap-3 rounded-lg border bg-card/80 p-4 sm:gap-5 sm:p-5 transition-colors focus-within:border-gold hover:border-gold">
      {/* The big numeral is decoration (aria-hidden); "Episode IV" below is the readable text.
          Filled gold in the serif face (14.7:1 on the card), so I, II and III read as
          numerals; data-episode-numeral is how the Playwright visual check finds it. */}
      <span
        aria-hidden="true"
        data-episode-numeral
        className="w-14 shrink-0 font-numeral text-3xl leading-none font-bold text-gold sm:w-24 sm:text-5xl"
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
