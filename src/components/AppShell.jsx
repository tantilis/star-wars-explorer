// The frame around every page: skip link, header with navigation, the main
// landmark the skip link jumps to, and the data credit.
//
// Layer: components (presentational). Used once, by AppLayout in
// app/routes.jsx, which passes the routed page in as children. Reads the
// favorites count through useFavorites() (the FavoritesStore contract behind
// context), never from localStorage directly.

import { Link, NavLink } from 'react-router'
import { useFavorites } from '@/favorites/FavoritesContext'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { cn } from '@/lib/utils'

// NavLink calls className with { isActive } so the current section can be
// styled (it also sets aria-current="page" on it). Like Angular's routerLinkActive.
const navLink = ({ isActive }) =>
  cn(
    'inline-flex min-h-11 items-center rounded-md px-3 hover:text-gold',
    isActive ? 'text-gold underline decoration-2 underline-offset-8' : 'text-foreground',
  )

/**
 * The page frame. `children` is whatever is nested between <AppShell> tags
 * (like Angular's <ng-content>), here the current route's page.
 * @param {{ children: import('react').ReactNode }} props
 */
export function AppShell({ children }) {
  const { favorites } = useFavorites()
  const online = useOnlineStatus()
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Skip link: the first focusable element; hidden until it receives
          keyboard focus, then jumps past the header to #main (WCAG 2.4.1). */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-gold focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          {/* Link/NavLink navigate inside the app without a page reload (Angular's routerLink). */}
          <Link
            to="/"
            className="font-heading text-xl font-black tracking-tight text-gold [font-stretch:125%]"
          >
            Star Wars Explorer
          </Link>
          <nav aria-label="Main">
            <ul className="flex gap-1">
              <li>
                {/* `end`: active only on "/" itself, not on every path that starts with "/". */}
                <NavLink to="/" end className={navLink}>
                  Films
                </NavLink>
              </li>
              <li>
                <NavLink to="/favorites" className={navLink}>
                  Favorites ({favorites.length})
                </NavLink>
              </li>
            </ul>
          </nav>
          {/* Announces favorite count changes politely, without moving focus. */}
          <p aria-live="polite" className="sr-only">
            {favorites.length === 1 ? '1 favorite' : `${favorites.length} favorites`}
          </p>
        </div>
      </header>

      {/* tabIndex -1 makes <main> focusable by script and by the skip link,
          without adding it to the Tab order. (Route changes focus the page's
          h1 instead; see PageHeading.)
          min-h-dvh (at least the viewport's height) keeps the footer below the
          fold while a page loads, so content arriving never pushes visible
          content down (no layout shift, CLS). */}
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto min-h-dvh w-full max-w-6xl flex-1 px-4 py-8 outline-none"
      >
        {/* Offline: queries are paused (TanStack Query resumes them when the
            connection returns), so say why nothing new is loading. The polite
            live region is always rendered, so screen readers hear the message
            when it appears. */}
        <div aria-live="polite">
          {!online && (
            <p className="mb-6 rounded-md border border-gold/60 px-4 py-3">
              You're offline. Anything still loading will finish when your connection is back.
            </p>
          )}
        </div>
        {children}
      </main>

      <footer className="border-t">
        {/* The credit opens in a new tab; noopener noreferrer gives that tab no
            handle back to this page. */}
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground">
          Live data from{' '}
          <a
            href="https://swapi.info"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4 hover:text-gold"
          >
            swapi.info
          </a>
          , the Star Wars API.
        </div>
      </footer>
    </div>
  )
}
