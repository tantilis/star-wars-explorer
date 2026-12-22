// Everything the app needs around it: the query cache, the API client, the
// favorites store and the screen-reader announcer. Each dependency can be
// injected (tests pass fakes); the defaults are the real implementations.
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

function defaultFavoritesStore() {
  return typeof localStorage === 'undefined'
    ? createMemoryFavoritesStore()
    : createLocalStorageFavoritesStore(localStorage)
}

export function AppProviders({ client, queryClient, favoritesStore, telemetry, children }) {
  // useState(() => ...) creates each default once per app, not on every render.
  const [swapi] = useState(() => client ?? createHttpSwapiClient())
  const [queries] = useState(() => queryClient ?? createQueryClient())
  const [store] = useState(() => favoritesStore ?? defaultFavoritesStore())
  const [tracker] = useState(() => telemetry ?? createTelemetry(config.telemetry))
  useTelemetryWiring(queries, tracker)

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
