// Container for one relation of a record (e.g. a film's characters): loads the
// linked records with useResources and hands them to the presentational
// RelatedList. Keeping the fetching here keeps RelatedList pure.
import { RelatedList } from '@/components/RelatedList'
import { useResources } from '@/hooks/useResources'

export function RelatedResources({ label, kind, urls, onSelect }) {
  const { items } = useResources(urls)
  return <RelatedList label={label} kind={kind} items={items} onSelect={onSelect} />
}
