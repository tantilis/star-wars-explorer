// Last line of defence (app layer): if a page throws while rendering, show a
// message and a Reload button instead of a blank screen, and report the error
// to telemetry. routes.jsx wraps every page in one. Depends on the Telemetry
// contract through context, never on a vendor SDK.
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
    this.context.trackException(error, { source: 'render' })
    console.error('Unhandled rendering error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    // ErrorPanel shows a generic message for errors that aren't API errors.
    return (
      <div className="flex flex-col gap-4">
        <ErrorPanel error={this.state.error} />
        <div>
          <Button size="lg" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      </div>
    )
  }
}
