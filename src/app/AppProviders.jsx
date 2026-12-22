// Everything the app needs around it (app layer): telemetry, the query cache,
// the API client, the favorites store and the screen-reader announcer.
// Used by App (with the real defaults) and by test helpers (with fakes).
//
// Dependency inversion through React context: a context provider is like
// registering a service in Angular DI or an IServiceCollection; any component
// below it can inject the service with its hook (useSwapiClient(),
// useFavorites(), useTelemetry()...). Components depend on the contracts
// (SwapiClient, FavoritesStore, Telemetry), never on fetch, localStorage or a
// vendor SDK, so each can be swapped for a fake in tests.
import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { AnnouncerProvider } from '@/a11y/Announcer'
import { createHttpSwapiClient } from '@/api/httpSwapiClient'
import { SwapiClientProvider } from '@/api/SwapiClientContext'
import {
  createLocalStorageFavoritesStore,
  createMemoryFavoritesStore,
} from '@/favorites/favoritesStore'
import { FavoritesProvider } from '@/favorites/FavoritesContext'
import { createQueryClient } from '@/hooks/queryClient'
import { config } from '@/config'
import { createTelemetry } from '@/telemetry/createTelemetry'
import { TelemetryContext } from '@/telemetry/TelemetryContext'
import { useTelemetryWiring } from '@/telemetry/useTelemetryWiring'

/** localStorage in the browser; memory where there is none (e.g. some test or server environments). */
function defaultFavoritesStore() {
  return typeof localStorage === 'undefined'
    ? createMemoryFavoritesStore()
    : createLocalStorageFavoritesStore(localStorage)
}

/**
 * Wraps `children` in every app-wide provider. Each dependency is optional:
 * pass one to override it (tests pass fakes), leave it out to get the real one.
 * The values are fixed on first render; changing a prop later has no effect.
 * @param {{ client?: import('@/api/SwapiClient').SwapiClient,
 *   queryClient?: import('@tanstack/react-query').QueryClient,
 *   favoritesStore?: import('@/favorites/favoritesStore').FavoritesStore,
 *   telemetry?: import('@/telemetry/createTelemetry').Telemetry,
 *   children: import('react').ReactNode }} props
 */
export function AppProviders({ client, queryClient, favoritesStore, telemetry, children }) {
  // useState(() => ...) creates each default once per app, not on every render
  // (a singleton per app instance). The setter is never used, so these never change.
  const [swapi] = useState(() => client ?? createHttpSwapiClient())
  const [queries] = useState(() => queryClient ?? createQueryClient())
  const [store] = useState(() => favoritesStore ?? defaultFavoritesStore())
  const [tracker] = useState(() => telemetry ?? createTelemetry(config.telemetry))
  // Reports failed queries and Core Web Vitals to telemetry.
  useTelemetryWiring(queries, tracker)

  // Nesting order: a component can only read providers above it. Telemetry is
  // outermost so everything inside, including the per-page ErrorBoundary, can
  // report. The others don't depend on each other; the query cache sits above
  // the API client because the data hooks use both. The announcer is innermost
  // so its live region renders next to the app content.
  // (React 19: a context object itself is the provider, <TelemetryContext value={...}>.)
  return (
    <TelemetryContext value={tracker}>
      <QueryClientProvider client={queries}>
        <SwapiClientProvider client={swapi}>
          <FavoritesProvider store={store}>
            <AnnouncerProvider>{children}</AnnouncerProvider>
          </FavoritesProvider>
        </SwapiClientProvider>
      </QueryClientProvider>
    </TelemetryContext>
  )
}
