// One generic detail page for people, planets, starships, vehicles and species
// (pages layer), routed at /:kind/:id by routes.jsx. It renders whatever the
// resource registry describes for the kind: label, icon, facts and related
// records. Open/closed principle: supporting a new kind or field is a registry
// change, never a change to this page. Data comes from the useResource hook;
// markup from presentational components. Films have their own richer page.
import { useParams } from 'react-router'
import { ErrorPanel } from '@/components/ErrorPanel'
import { FactList } from '@/components/FactList'
import { FavoriteToggle } from '@/components/FavoriteToggle'
import { LoadingGrid } from '@/components/LoadingGrid'
import { PageHeading } from '@/components/PageHeading'
import { isResourceKind } from '@/domain/ids'
import { useResource } from '@/hooks/useResource'
import { getDefinition } from '@/resources/registry'
import { isValidId } from './isValidId'
import { NotFoundPage } from './NotFoundPage'
import { RelatedResources } from './RelatedResources'
import { useRetryWithFocus } from './useRetryWithFocus'

/**
 * Route entry for /:kind/:id. Validates both parameters, then renders the record.
 * Anything else ("/starships/abc", "/films/1" via this route, "/foo/1") shows
 * Not Found without a request.
 */
export function ResourceDetailPage() {
  const { kind, id } = useParams()
  // Validate route params before anything is fetched. The route pattern
  // matches any "/x/y", so the kind must be checked against the known kinds;
  // films are excluded because /films/:id is routed to FilmDetailPage.
  if (!kind || !isResourceKind(kind) || kind === 'films' || !isValidId(id)) {
    return <NotFoundPage />
  }
  // `key` forces a remount per record, so following a related link (e.g. a
  // planet's resident) starts the page fresh rather than reusing the old one.
  return <ResourceDetail key={`${kind}/${id}`} kind={kind} id={id} />
}

/** The record itself; `kind` and `id` are already validated. */
function ResourceDetail({ kind, id }) {
  // How this kind is displayed (label, icon, facts, relations). The page itself
  // treats every kind the same way.
  const definition = getDefinition(kind)
  const { data, isLoading, isRetrying, error, retry } = useResource(kind, id)
  const { focusRequest, retryAndFocus } = useRetryWithFocus(retry)
  // Capitalised so JSX treats it as a component (<Icon />), not an HTML tag.
  const Icon = definition.icon

  // The API answered 404: same page as a bad URL.
  if (error?.isNotFound) return <NotFoundPage />

  // No record yet: either still loading or failed (with a Retry button).
  if (!data) {
    const label = definition.singular.toLowerCase()
    return (
      <div className="flex flex-col gap-6">
        <PageHeading
          title={error ? `${definition.singular} unavailable` : `Loading ${label}`}
          busy={isLoading}
          focusRequest={focusRequest}
        />
        {error ? (
          <ErrorPanel
            title={`This ${label} could not be loaded`}
            error={error}
            onRetry={retryAndFocus}
          />
        ) : (
          <LoadingGrid variant="list" label={`Loading ${label}`} retrying={isRetrying} />
        )}
      </div>
    )
  }

  const name = definition.nameOf(data)
  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-lg text-gold">
          <Icon aria-hidden="true" className="size-5" />
          {definition.singular}
        </p>
        <div className="flex items-start gap-3">
          <PageHeading title={name} focusRequest={focusRequest} />
          {/* Only characters (and films) can be favorited; see favoriteSchema. */}
          {kind === 'people' && (
            <FavoriteToggle favorite={{ url: data.url, kind: 'people', name }} />
          )}
        </div>
        <div className="max-w-3xl">
          <FactList
            facts={definition.fields.map((f) => ({ label: f.label, value: f.value(data) }))}
          />
        </div>
      </header>

      {/* One section per relation in the registry (e.g. a planet's residents and films). */}
      {definition.relations.map((relation) => (
        <section
          key={relation.label}
          aria-labelledby={`rel-${relation.label}`}
          className="flex flex-col gap-3"
        >
          <h2 id={`rel-${relation.label}`} className="text-2xl font-bold">
            {relation.label}
          </h2>
          <RelatedResources
            label={relation.label}
            kind={relation.kind}
            urls={relation.urls(data)}
          />
        </section>
      ))}
    </article>
  )
}
