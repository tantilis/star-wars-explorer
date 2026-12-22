// Not Found page (pages layer). Shown for unknown routes, invalid route ids and
// records the API answers 404 for. Used by routes.jsx and by the detail pages,
// which render it directly instead of redirecting, so the URL the user typed
// stays in the address bar. Depends only on PageHeading and react-router.
import { Link } from 'react-router'
import { PageHeading } from '@/components/PageHeading'

/**
 * The "not found" message with a link back to the film list. No props, no requests.
 * A React component is just a function that returns markup (JSX); React calls
 * it whenever it needs to draw it.
 */
export function NotFoundPage() {
  return (
    <div className="flex flex-col gap-4">
      {/* PageHeading also sets document.title and moves focus here after navigation. */}
      <PageHeading title="Not found" />
      <p className="max-w-prose text-lg text-muted-foreground">
        This page isn&apos;t in the Star Wars archives. The link may be wrong, or the record may not
        exist.
      </p>
      <p>
        {/* <Link> navigates inside the app (no full page reload), like Angular's routerLink. */}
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
