// The app root (app layer): browser routing, then the providers, then the
// layout with its routes. main.jsx renders it; the smoke test renders it too.
// Composition root: this is the one place that decides which concrete
// implementations the rest of the app gets (via AppProviders' defaults).
import { useState } from 'react'
import { BrowserRouter } from 'react-router'
import { config } from '@/config'
import { createTelemetry } from '@/telemetry/createTelemetry'
import { AppProviders } from './AppProviders'
import { ErrorBoundary } from './ErrorBoundary'
import { AppLayout } from './routes'

/**
 * The whole application. Every other real dependency is created by
 * AppProviders' defaults; tests that need fakes render AppProviders directly.
 * `children` (the elements nested inside a component's tags) is how each
 * wrapper below receives what it wraps, like <ng-content> in Angular.
 * @param {{ telemetry?: import('@/telemetry/createTelemetry').Telemetry }} props
 *   telemetry: defaults to the configured one; a test passes a fake.
 */
export default function App({ telemetry }) {
  // Created here, once, rather than inside AppProviders, because the root error
  // boundary sits outside the providers and must report to the same telemetry.
  const [tracker] = useState(() => telemetry ?? createTelemetry(config.telemetry))
  return (
    // Root error boundary: catches anything the per-page boundaries can't
    // (the layout, the shell, the providers), so the user never gets a blank
    // page. Then the router, so everything inside can read the current location.
    <ErrorBoundary standalone telemetry={tracker}>
      <BrowserRouter>
        <AppProviders telemetry={tracker}>
          <AppLayout />
        </AppProviders>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
