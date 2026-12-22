// The route table and the app layout around it (app layer). App renders
// AppLayout inside the router and providers. Each page gets its own error
// boundary, reset on navigation, so one broken page never takes down the app
// and the user can always navigate away from it.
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

/**
 * The URL-to-page table, like Angular's Routes array. React Router picks the
 * most specific match, so "/films/:id" and "/favorites" win over "/:kind/:id"
 * regardless of order.
 */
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

/**
 * The shell (header, navigation, main region) with the current page inside it,
 * plus page-view tracking. Must be rendered inside the router.
 */
export function AppLayout() {
  const location = useLocation()
  return (
    // Tracks whether the user has navigated yet, so pages move focus only after a navigation.
    <NavigationStateProvider>
      <AppShell>
        {/* `key` forces a remount: a new path gives a fresh boundary, which clears
            a previous page's error. (A query-string change keeps the same boundary.) */}
        <ErrorBoundary key={location.pathname}>
          <AppRoutes />
        </ErrorBoundary>
        {/* Outside the boundary, so page views are tracked even when a page fails. */}
        <PageViewTracker />
      </AppShell>
    </NavigationStateProvider>
  )
}
