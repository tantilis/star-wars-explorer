// The Films page, the app's home (pages layer): every film, with a validated
// search form. It composes the useFilms hook (data), the pure filter functions
// in domain/filmFilters (rules) and presentational components (markup).
//
// The filters live in the URL query string, not in component state: the URL is
// the single source of truth, so a search can be bookmarked or shared, and
// Back/Forward step through earlier searches.
import { useSearchParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { ErrorPanel } from '@/components/ErrorPanel'
import { FilmGrid } from '@/components/FilmGrid'
import { FilmSearchForm } from '@/components/FilmSearchForm'
import { LoadingGrid } from '@/components/LoadingGrid'
import { PageHeading } from '@/components/PageHeading'
import {
  applyFilmFilters,
  filtersFromSearchParams,
  filtersToSearchParams,
} from '@/domain/filmFilters'
import { useFilms } from '@/hooks/useFilms'
import { useTelemetry } from '@/telemetry/TelemetryContext'
import { useRetryWithFocus } from './useRetryWithFocus'

// Read once at module load: the latest year the form accepts.
const currentYear = new Date().getFullYear()

/** The status line above the results, e.g. "6 films" or "2 films match". */
function resultMessage(count, total, filtered) {
  if (!filtered) return `${total} films`
  if (count === 0) return 'No films match'
  return count === 1 ? '1 film matches' : `${count} films match`
}

/**
 * Lists the films, filtered and sorted by the URL's query string
 * (`?q=hope&from=1977&to=1983&sort=release`).
 * Side effects: submitting the form pushes a history entry and sends a
 * `film_search` telemetry event (flags only, never the search text).
 */
export function FilmsPage() {
  // Custom hooks: useFilms loads (and caches) every film through TanStack
  // Query; useSearchParams reads and writes the URL query string, like
  // ActivatedRoute.queryParamMap plus router.navigate in Angular.
  const { films, isLoading, isRetrying, error, retry } = useFilms()
  const { focusRequest, retryAndFocus } = useRetryWithFocus(retry)
  const [searchParams, setSearchParams] = useSearchParams()
  const telemetry = useTelemetry()

  // Derived on every render from the URL (no copy kept in state, so the two can't drift).
  // Invalid values in a hand-edited URL fall back to their defaults.
  const filters = filtersFromSearchParams(searchParams, currentYear)
  // Normalised from what was understood, so ignored params (?foo=1) don't count.
  const canonical = filtersToSearchParams(filters).toString()
  const filtered = canonical !== ''
  // Filtering happens in memory: all films arrive in one request.
  const results = films ? applyFilmFilters(films, filters) : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {/* busy: PageHeading waits for loading to finish before announcing the page. */}
        <PageHeading title="Films" busy={isLoading} focusRequest={focusRequest}>
          The films
        </PageHeading>
        <p className="max-w-prose text-lg text-muted-foreground">
          The Skywalker saga, live from the Star Wars API. Choose a film to see its opening crawl,
          characters, planets and ships.
        </p>
      </div>

      <FilmSearchForm
        // `key` forces a remount: when it changes React throws the old form away
        // and builds a new one. The form only reads `initial` when it is created,
        // so remounting whenever the URL changes (back/forward, reset) makes it show
        // the URL's filters.
        key={searchParams.toString()}
        initial={filters}
        currentYear={currentYear}
        // Callback props are how a child reports to its parent (like @Output() events).
        onSubmit={(next) => {
          const params = filtersToSearchParams(next)
          // An unchanged search adds no history entry (Back stays one press).
          if (params.toString() !== canonical) setSearchParams(params)
          // Flags only: the search text itself is never sent.
          telemetry.trackEvent('film_search', {
            hasText: next.q !== '',
            hasYears: next.from !== '' || next.to !== '',
            sort: next.sort,
          })
        }}
        // Clear the query string only if a filter is active, again to avoid a needless history entry.
        onReset={() => filtered && setSearchParams({})}
      />

      {/* Loading, then error, then results: a chained ternary picks exactly one. */}
      {isLoading ? (
        <LoadingGrid variant="cards" label="Loading films" retrying={isRetrying} />
      ) : error ? (
        <ErrorPanel title="The films could not be loaded" error={error} onRetry={retryAndFocus} />
      ) : (
        // <>...</> is a Fragment: groups siblings without adding a DOM element.
        <>
          {/* role="status" is a polite live region: screen readers read the new
              count after each search without moving focus. */}
          <p role="status" className="text-muted-foreground">
            {resultMessage(results.length, films?.length ?? 0, filtered)}
          </p>
          {results.length > 0 ? (
            <FilmGrid films={results} />
          ) : (
            <EmptyState
              title={filters.q ? `No films match “${filters.q}”` : 'No films match these filters'}
              hint="Try a different word or a wider range of years, or reset the search."
            />
          )}
        </>
      )}
    </div>
  )
}
