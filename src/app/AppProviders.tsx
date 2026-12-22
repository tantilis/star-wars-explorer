// Everything the app needs around it: the query cache, the API client, the
// favorites store and the screen-reader announcer. Each dependency can be
// injected (tests pass fakes); the defaults are the real implementations.
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { AnnouncerProvider } from '@/a11y/Announcer'
import { createHttpSwapiClient } from '@/api/httpSwapiClient'
import type { SwapiClient } from '@/api/SwapiClient'
import { SwapiClientProvider } from '@/api/SwapiClientContext'
import {
  createLocalStorageFavoritesStore,
  createMemoryFavoritesStore,
  type FavoritesStore,
} from '@/favorites/favoritesStore'
import { FavoritesProvider } from '@/favorites/FavoritesContext'
import { createQueryClient } from '@/hooks/queryClient'

export interface AppProvidersProps {
  client?: SwapiClient
  queryClient?: QueryClient
  favoritesStore?: FavoritesStore
  children: ReactNode
}

function defaultFavoritesStore(): FavoritesStore {
  return typeof localStorage === 'undefined'
    ? createMemoryFavoritesStore()
    : createLocalStorageFavoritesStore(localStorage)
}

export function AppProviders({ client, queryClient, favoritesStore, children }: AppProvidersProps) {
  // useState(() => ...) creates each default once per app, not on every render.
  const [swapi] = useState(() => client ?? createHttpSwapiClient())
  const [queries] = useState(() => queryClient ?? createQueryClient())
  const [store] = useState(() => favoritesStore ?? defaultFavoritesStore())

  return (
    <QueryClientProvider client={queries}>
      <SwapiClientProvider client={swapi}>
        <FavoritesProvider store={store}>
          <AnnouncerProvider>{children}</AnnouncerProvider>
        </FavoritesProvider>
      </SwapiClientProvider>
    </QueryClientProvider>
  )
}
