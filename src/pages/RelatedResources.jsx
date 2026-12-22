// Container for one relation of a record, e.g. a film's characters (pages layer).
// Used by FilmDetailPage (inside each tab) and ResourceDetailPage (one section
// per relation). It loads the linked records with the useResources hook and
// hands them to the presentational RelatedList, so RelatedList never fetches
// (single responsibility: this file fetches, RelatedList draws).
import { RelatedList } from '@/components/RelatedList'
import { useResources } from '@/hooks/useResources'

/**
 * Loads the records behind `urls` and renders them as a list.
 * Each record is its own cached query, fetched in parallel; a record already
 * loaded elsewhere (e.g. the same character in another film) comes from the cache.
 * Props are the component's inputs, like @Input() fields in Angular.
 * @param {{ label: string, kind: import('@/domain/types').ResourceKind, urls: string[],
 *   onSelect?: (url: string) => void }} props
 *   label: accessible name of the list; kind: what the URLs point to; urls: SWAPI
 *   URLs in display order; onSelect: when given, items are buttons that call it
 *   instead of links to the record's page.
 */
export function RelatedResources({ label, kind, urls, onSelect }) {
  const { items } = useResources(urls)
  return <RelatedList label={label} kind={kind} items={items} onSelect={onSelect} />
}
