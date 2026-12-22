// The app root (app layer): browser routing, then the providers, then the
// layout with its routes. main.jsx renders it; the smoke test renders it too.
// Composition root: this is the one place that decides which concrete
// implementations the rest of the app gets (via AppProviders' defaults).
import { BrowserRouter } from 'react-router'
import { AppProviders } from './AppProviders'
import { ErrorBoundary } from './ErrorBoundary'
import { AppLayout } from './routes'

/**
 * The whole application. Takes no props: every real dependency is created by
 * AppProviders' defaults. Tests that need fakes render AppProviders directly.
 * `children` (the elements nested inside a component's tags) is how each
 * wrapper below receives what it wraps, like <ng-content> in Angular.
 */
export default function App() {
  return (
    // The router is outermost so everything inside (layout, pages, links) can read the current location.
    // Root error boundary: catches anything the per-page boundaries can't
    // (the layout, the shell, the providers), so the user never gets a blank page.
    <ErrorBoundary standalone>
      <BrowserRouter>
        <AppProviders>
          <AppLayout />
        </AppProviders>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
