// The detail view for one film: facts, the opening crawl, and tabs for its
// characters, planets, starships, vehicles and species (from the registry).
// Choosing a character opens their bio in a side sheet.
import { useState } from 'react'
import { useParams } from 'react-router'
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

export function FilmDetailPage() {
  const { id } = useParams()
  if (!isValidId(id)) return <NotFoundPage />
  // A new key per film resets all page state (tab, open sheet) when the film changes.
  return <FilmDetail key={id} id={id} />
}

function FilmDetail({ id }) {
  const films = getDefinition('films')
  const { data: film, isLoading, error, retry } = useResource('films', id)
  // The selected character outlives the sheet's close animation, so the sheet
  // never flashes back to "Loading character" while it slides away.
  const [selected, setSelected] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const character = useResource('people', selected ? idFromUrl(selected) : undefined)

  if (error?.isNotFound) return <NotFoundPage />

  if (!film) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeading title={error ? 'Film unavailable' : 'Loading film'} busy={isLoading} />
        {error ? (
          <ErrorPanel title="This film could not be loaded" error={error} onRetry={retry} />
        ) : (
          <LoadingGrid variant="list" label="Loading film" />
        )}
      </div>
    )
  }

  return (
    <article className="flex flex-col gap-10">
      <header className="relative flex flex-col gap-4">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-0 hidden sm:block font-heading text-[9rem] leading-none font-black text-transparent opacity-40 select-none [-webkit-text-stroke:2px_var(--gold)] [font-stretch:75%] sm:text-[12rem]"
        >
          {toRoman(film.episode_id)}
        </span>
        <p className="text-lg text-gold">Episode {toRoman(film.episode_id)}</p>
        <div className="flex items-start gap-3">
          <PageHeading title={film.title} className="max-w-3xl" />
          <FavoriteToggle favorite={{ url: film.url, kind: 'films', name: film.title }} />
        </div>
        <div className="relative max-w-3xl">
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
        <Tabs defaultValue={films.relations[0].label}>
          <TabsList className="flex-wrap justify-start group-data-horizontal/tabs:h-auto">
            {films.relations.map((relation) => (
              <TabsTrigger
                key={relation.label}
                value={relation.label}
                className="min-h-10 flex-none px-3"
              >
                {relation.label} ({relation.urls(film).length})
              </TabsTrigger>
            ))}
          </TabsList>
          {films.relations.map((relation) => (
            <TabsContent key={relation.label} value={relation.label} className="pt-4">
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
