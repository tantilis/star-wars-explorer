// The frame around every page: skip link, header with navigation, the main
// landmark the skip link jumps to, and the data credit.
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { useFavorites } from '@/favorites/FavoritesContext'
import { cn } from '@/lib/utils'

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex min-h-11 items-center rounded-md px-3 hover:text-gold',
    isActive ? 'text-gold underline decoration-2 underline-offset-8' : 'text-foreground',
  )

export function AppShell({ children }: { children: ReactNode }) {
  const { favorites } = useFavorites()
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-gold focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Link
            to="/"
            className="font-heading text-xl font-black tracking-tight text-gold [font-stretch:125%]"
          >
            Star Wars Explorer
          </Link>
          <nav aria-label="Main">
            <ul className="flex gap-1">
              <li>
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

      {/* tabIndex -1 lets the skip link (and route changes) move focus here. */}
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none"
      >
        {children}
      </main>

      <footer className="border-t">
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
