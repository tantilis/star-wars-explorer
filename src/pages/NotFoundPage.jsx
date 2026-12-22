// Shown for unknown routes, bad ids and records the API doesn't have.
import { Link } from 'react-router'
import { PageHeading } from '@/components/PageHeading'

export function NotFoundPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Not found" />
      <p className="max-w-prose text-lg text-muted-foreground">
        This page isn&apos;t in the Star Wars archives. The link may be wrong, or the record may not
        exist.
      </p>
      <p>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-md bg-gold px-5 font-bold text-primary-foreground"
        >
          Browse the films
        </Link>
      </p>
    </div>
  )
}
