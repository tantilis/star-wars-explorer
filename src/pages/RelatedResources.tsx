// Container for one relation of a record (e.g. a film's characters): loads the
// linked records with useResources and hands them to the presentational
// RelatedList. Keeping the fetching here keeps RelatedList pure.
import { RelatedList } from '@/components/RelatedList'
import type { ResourceKind } from '@/domain/types'
import { useResources } from '@/hooks/useResources'

export interface RelatedResourcesProps {
  label: string
  kind: ResourceKind
  urls: string[]
  onSelect?: (url: string) => void
}

export function RelatedResources({ label, kind, urls, onSelect }: RelatedResourcesProps) {
  const { items } = useResources(urls)
  return <RelatedList label={label} kind={kind} items={items} onSelect={onSelect} />
}
