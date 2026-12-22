// The route table, inside the app shell. Each page gets its own error boundary
// (reset on navigation via the key) so one broken page never takes down the app.
import { Route, Routes, useLocation } from 'react-router'
import { NavigationStateProvider } from '@/a11y/NavigationState'
import { AppShell } from '@/components/AppShell'
import { FavoritesPage } from '@/pages/FavoritesPage'
import { FilmDetailPage } from '@/pages/FilmDetailPage'
import { FilmsPage } from '@/pages/FilmsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ResourceDetailPage } from '@/pages/ResourceDetailPage'
import { PageViewTracker } from '@/telemetry/PageViewTracker'
import { ErrorBoundary } from './ErrorBoundary'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<FilmsPage />} />
      <Route path="/films/:id" element={<FilmDetailPage />} />
      <Route path="/favorites" element={<FavoritesPage />} />
      {/* people, planets, starships, vehicles, species: validated inside the page */}
      <Route path="/:kind/:id" element={<ResourceDetailPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export function AppLayout() {
  const location = useLocation()
  return (
    <NavigationStateProvider>
      <AppShell>
        <ErrorBoundary key={location.pathname}>
          <AppRoutes />
        </ErrorBoundary>
        <PageViewTracker />
      </AppShell>
    </NavigationStateProvider>
  )
}
