// The master view: every film, with a validated search form whose filters live
// in the URL (shareable, and the back button works).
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

const currentYear = new Date().getFullYear()

function resultMessage(count, total, filtered) {
  if (!filtered) return `${total} films`
  if (count === 0) return 'No films match'
  return count === 1 ? '1 film matches' : `${count} films match`
}

export function FilmsPage() {
  const { films, isLoading, error, retry } = useFilms()
  const [searchParams, setSearchParams] = useSearchParams()
  const telemetry = useTelemetry()
  const filters = filtersFromSearchParams(searchParams, currentYear)
  // Normalised from what was understood, so ignored params (?foo=1) don't count.
  const canonical = filtersToSearchParams(filters).toString()
  const filtered = canonical !== ''
  const results = films ? applyFilmFilters(films, filters) : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <PageHeading title="Films" busy={isLoading}>
          The films
        </PageHeading>
        <p className="max-w-prose text-lg text-muted-foreground">
          The Skywalker saga, live from the Star Wars API. Choose a film to see its opening crawl,
          characters, planets and ships.
        </p>
      </div>

      <FilmSearchForm
        // Remount when the URL changes (back/forward, reset) so the form shows the URL's filters.
        key={searchParams.toString()}
        initial={filters}
        currentYear={currentYear}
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
        onReset={() => filtered && setSearchParams({})}
      />

      {isLoading ? (
        <LoadingGrid variant="cards" label="Loading films" />
      ) : error ? (
        <ErrorPanel title="The films could not be loaded" error={error} onRetry={retry} />
      ) : (
        <>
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
