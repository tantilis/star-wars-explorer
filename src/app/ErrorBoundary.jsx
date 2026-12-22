// Last line of defence (app layer): if a page throws while rendering, show a
// message and a Reload button instead of a blank screen, and report the error
// to telemetry. routes.jsx wraps every page in one, and App.jsx wraps the
// whole app in a standalone one for errors above the pages (layout, shell,
// providers). Depends on the Telemetry contract through context, never on a
// vendor SDK; outside the providers that is the silent default.
//
// Why a class component: React has no hook for catching render errors. An
// error boundary must be a class with getDerivedStateFromError and/or
// componentDidCatch, even in React 19. Everything else in the app is a function component.
//
// What it catches: errors thrown while rendering components below it. Not
// errors in event handlers or async code; failed API requests are not thrown
// at all but come back from the data hooks as `error` and are shown by each page.
import { Component } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorPanel } from '@/components/ErrorPanel'
import { TelemetryContext } from '@/telemetry/TelemetryContext'

/**
 * Renders `children`, or an error panel once any of them throws while rendering.
 * Side effects: reports the error to telemetry and logs it to the console.
 * It stays in the error state until it is remounted (routes.jsx does that on
 * navigation) or the page is reloaded.
 * @param {{ children: import('react').ReactNode, standalone?: boolean,
 *   telemetry?: import('@/telemetry/createTelemetry').Telemetry }} props
 *   standalone: the fallback replaces the whole page (no AppShell around it),
 *   so it brings its own <main> landmark and <h1>.
 *   telemetry: where to report; needed by the root boundary, which sits outside
 *   the providers. Defaults to the TelemetryContext.
 */
export class ErrorBoundary extends Component {
  // Class components can't call hooks, so they read one context through contextType.
  static contextType = TelemetryContext

  state = { error: null }

  // Called during rendering when a child throws: the returned object becomes
  // the new state, so the next render shows the fallback.
  static getDerivedStateFromError(error) {
    return { error }
  }

  // Called after the fallback is shown: the place for side effects (reporting).
  componentDidCatch(error, info) {
    console.error('Unhandled rendering error', error, info.componentStack)
    // A failure to report must never break the fallback (telemetry is optional).
    try {
      ;(this.props.telemetry ?? this.context).trackException(error, { source: 'render' })
    } catch {
      // Nothing else to do: the error is already logged above.
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    // ErrorPanel shows a generic message for errors that aren't API errors.
    const fallback = (
      <div className="flex flex-col gap-4">
        <ErrorPanel error={this.state.error} />
        <div>
          <Button size="lg" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      </div>
    )
    if (!this.props.standalone) return fallback
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
        <h1 className="font-heading text-4xl font-black">Star Wars Explorer</h1>
        {fallback}
      </main>
    )
  }
}
