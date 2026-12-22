// Turns a SWAPI URL into a link to that record's page in this app.
//
// Layer: components. Used by FavoritesPage. The route
// comes from the resource registry and the kind/id from domain/ids, so this
// file holds no URL rules of its own.
import { Link } from 'react-router'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import { getDefinition } from '@/resources/registry'

/**
 * A link to the record's in-app page, or plain text when the URL is not a
 * kind this app knows (so a bad link never routes to a missing page).
 * @param {{ url: string, label: string }} props
 *   url: the SWAPI URL, e.g. "https://swapi.info/api/planets/1". label: the link text.
 */
export function ResourceLink({ url, label }) {
  const kind = kindFromUrl(url)
  if (!kind) return <span>{label}</span>
  return (
    <Link
      to={getDefinition(kind).path(idFromUrl(url))}
      className="text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold"
    >
      {label}
    </Link>
  )
}
