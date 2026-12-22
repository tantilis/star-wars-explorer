// The detail page for one film (pages layer): facts, the opening crawl, and
// tabs for its characters, planets, starships, vehicles and species. Choosing a
// character opens their bio in a side sheet, so the film stays in view.
// It composes the useResource hook (data), the resource registry (which facts
// and relations a film has) and presentational components (markup). Routed at
// /films/:id by routes.jsx.
import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { CharacterSheet } from '@/components/CharacterSheet'
import { ErrorPanel } from '@/components/ErrorPanel'
import { FactList } from '@/components/FactList'
import { FavoriteToggle } from '@/components/FavoriteToggle'
import { LoadingGrid } from '@/components/LoadingGrid'
import { OpeningCrawl } from '@/components/OpeningCrawl'
import { PageHeading } from '@/components/PageHeading'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toRoman } from '@/domain/format'
import { idFromUrl } from '@/domain/ids'
import { useResource } from '@/hooks/useResource'
import { getDefinition } from '@/resources/registry'
import { isValidId } from './isValidId'
import { NotFoundPage } from './NotFoundPage'
import { RelatedResources } from './RelatedResources'
import { useRetryWithFocus } from './useRetryWithFocus'

/**
 * Route entry for /films/:id. Validates the id, then renders the film.
 * An invalid id ("abc", "0") shows Not Found without making a request.
 */
export function FilmDetailPage() {
  // useParams reads the route parameters, like ActivatedRoute.snapshot.params.
  const { id } = useParams()
  if (!isValidId(id)) return <NotFoundPage />
  // `key` forces a remount. Going from /films/1 to /films/2 keeps the same
  // component on screen, so React would otherwise reuse it with the old film's
  // state (the open character sheet). A new key per film starts it fresh.
  return <FilmDetail key={id} id={id} />
}

/** The film itself; `id` is already validated. */
function FilmDetail({ id }) {
  // The registry describes a film's facts and relations; the page just renders them.
  const films = getDefinition('films')
  // Cached by TanStack Query: revisiting a film (within 30 minutes of leaving it) shows it
  // instantly, with no request.
  const { data: film, isLoading, isRetrying, error, retry } = useResource('films', id)
  const { focusRequest, retryAndFocus } = useRetryWithFocus(retry)
  // The open tab lives in the URL (?tab=planets), so Back from a record opened
  // in a tab returns to that tab, and a link can name one. An unknown or missing
  // value means the first tab. Switching tabs replaces the history entry (Back
  // still leaves the page in one step), and keepFocus leaves focus on the tab
  // instead of moving it to the page heading as a new page would.
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = films.relations.find((r) => r.kind === searchParams.get('tab'))
  const tab = (requested ?? films.relations[0]).kind
  const openTab = (kind) =>
    setSearchParams({ tab: kind }, { replace: true, state: { keepFocus: true } })
  // useState: a value React keeps between renders; calling the setter re-renders
  // the component (like a field whose change triggers Angular's change detection).
  // The selected character outlives the sheet's close animation, so the sheet
  // never flashes back to "Loading character" while it slides away.
  const [selected, setSelected] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  // Passing undefined as the id disables the query: nothing loads until a character is chosen.
  const character = useResource('people', selected ? idFromUrl(selected) : undefined)

  // The API answered 404: same page as a bad URL.
  if (error?.isNotFound) return <NotFoundPage />

  // No film yet: either still loading or failed (with a Retry button).
  if (!film) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeading
          title={error ? 'Film unavailable' : 'Loading film'}
          busy={isLoading}
          focusRequest={focusRequest}
        />
        {error ? (
          <ErrorPanel title="This film could not be loaded" error={error} onRetry={retryAndFocus} />
        ) : (
          <LoadingGrid variant="list" label="Loading film" retrying={isRetrying} />
        )}
      </div>
    )
  }

  return (
    <article className="flex flex-col gap-10">
      <header className="relative flex flex-col gap-4">
        {/* Decorative giant episode numeral; aria-hidden so screen readers skip it
            (the "Episode IV" line below carries the same information). Filled gold at 50%
            opacity is still about 4.4:1 on the background, above the 3:1 for graphics. */}
        <span
          aria-hidden="true"
          data-episode-numeral
          className="pointer-events-none absolute -top-4 right-0 hidden font-numeral text-[8rem] leading-none font-bold text-gold opacity-50 select-none sm:block sm:text-[10rem]"
        >
          {toRoman(film.episode_id)}
        </span>
        <p className="text-lg text-gold">Episode {toRoman(film.episode_id)}</p>
        <div className="flex items-start gap-3">
          <PageHeading title={film.title} className="max-w-3xl" focusRequest={focusRequest} />
          <FavoriteToggle favorite={{ url: film.url, kind: 'films', name: film.title }} />
        </div>
        <div className="relative max-w-3xl">
          {/* Episode is already shown above the title, so it is left out of the facts. */}
          <FactList
            facts={films.fields
              .filter((f) => f.label !== 'Episode')
              .map((f) => ({ label: f.label, value: f.value(film) }))}
          />
        </div>
      </header>

      <section aria-labelledby="crawl-heading" className="flex flex-col gap-3">
        <h2 id="crawl-heading" className="text-2xl font-bold">
          Opening crawl
        </h2>
        <OpeningCrawl text={film.opening_crawl} title={film.title} episode={film.episode_id} />
      </section>

      <section aria-labelledby="related-heading" className="flex flex-col gap-4">
        <h2 id="related-heading" className="text-2xl font-bold">
          In this film
        </h2>
        {/* One tab per relation in the registry. Radix Tabs mounts only the active
            panel, so a tab's records are fetched the first time it is opened.
            The open tab is kept in the URL (?tab=planets): see openTab above. */}
        <Tabs value={tab} onValueChange={openTab}>
          <TabsList className="flex-wrap justify-start group-data-horizontal/tabs:h-auto">
            {films.relations.map((relation) => (
              <TabsTrigger
                key={relation.kind}
                value={relation.kind}
                className="min-h-10 flex-none px-3"
              >
                {relation.label} ({relation.urls(film).length})
              </TabsTrigger>
            ))}
          </TabsList>
          {films.relations.map((relation) => (
            <TabsContent key={relation.kind} value={relation.kind} className="pt-4">
              <RelatedResources
                label={relation.label}
                kind={relation.kind}
                urls={relation.urls(film)}
                // Characters open in the bio sheet; everything else links to its page.
                onSelect={
                  relation.kind === 'people'
                    ? (url) => {
                        setSelected(url)
                        setSheetOpen(true)
                      }
                    : undefined
                }
              />
            </TabsContent>
          ))}
        </Tabs>
      </section>

      {/* Controlled by this page: it decides when the sheet is open, and the
          sheet reports close requests (Escape, close button) via onOpenChange. */}
      <CharacterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        person={character.data}
        isLoading={character.isLoading}
        error={character.error}
        onRetry={character.retry}
      />
    </article>
  )
}
