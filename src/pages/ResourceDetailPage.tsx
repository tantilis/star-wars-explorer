// One generic page for people, planets, starships, vehicles and species. It
// renders whatever the registry describes for the kind (open/closed: a new
// kind or field is a registry change, not a page change).
import { useParams } from 'react-router'
import { ErrorPanel } from '@/components/ErrorPanel'
import { FactList } from '@/components/FactList'
import { FavoriteToggle } from '@/components/FavoriteToggle'
import { LoadingGrid } from '@/components/LoadingGrid'
import { PageHeading } from '@/components/PageHeading'
import { isResourceKind } from '@/domain/ids'
import type { ResourceKind, ResourceMap } from '@/domain/types'
import { useResource } from '@/hooks/useResource'
import { getDefinition, type ResourceDefinition } from '@/resources/registry'
import { isValidId } from './isValidId'
import { NotFoundPage } from './NotFoundPage'
import { RelatedResources } from './RelatedResources'

export function ResourceDetailPage() {
  const { kind, id } = useParams()
  // Validate route params before anything is fetched.
  if (!kind || !isResourceKind(kind) || kind === 'films' || !isValidId(id)) {
    return <NotFoundPage />
  }
  return <ResourceDetail key={`${kind}/${id}`} kind={kind} id={id} />
}

function ResourceDetail({ kind, id }: { kind: ResourceKind; id: string }) {
  // Widen to the generic definition: the page treats every kind the same way.
  const definition = getDefinition(kind) as unknown as ResourceDefinition<ResourceKind>
  const { data, isLoading, error, retry } = useResource(kind, id)
  const Icon = definition.icon

  if (error?.isNotFound) return <NotFoundPage />

  if (!data) {
    const label = definition.singular.toLowerCase()
    return (
      <div className="flex flex-col gap-6">
        <PageHeading
          title={error ? `${definition.singular} unavailable` : `Loading ${label}`}
          busy={isLoading}
        />
        {error ? (
          <ErrorPanel title={`This ${label} could not be loaded`} error={error} onRetry={retry} />
        ) : (
          <LoadingGrid variant="list" label={`Loading ${label}`} />
        )}
      </div>
    )
  }

  const name = definition.nameOf(data as ResourceMap[ResourceKind])
  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-lg text-gold">
          <Icon aria-hidden="true" className="size-5" />
          {definition.singular}
        </p>
        <div className="flex items-start gap-3">
          <PageHeading title={name} />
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
