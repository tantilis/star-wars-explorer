// Turns a SWAPI URL into a link to that record's page in this app.
import { Link } from 'react-router'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import { getDefinition } from '@/resources/registry'

export function ResourceLink({ url, label }: { url: string; label: string }) {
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
