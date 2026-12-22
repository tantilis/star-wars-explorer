// Tracks a page view whenever the route changes (telemetry layer). AppLayout
// renders it once, next to the routes. Depends on react-router for the
// location and on the Telemetry contract through context.
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useTelemetry } from './TelemetryContext'

/**
 * Sends trackPageView on every path change. The view is named by route
 * ("/films/:id") so views of every film group together; the full path goes
 * along as the URI. Query strings are not tracked (they can hold search text).
 * Renders nothing: a component that exists only for its effect.
 */
export function PageViewTracker() {
  const { pathname } = useLocation()
  const telemetry = useTelemetry()
  // useEffect with [telemetry, pathname]: runs after the first render and again
  // whenever the path changes (a search-only change keeps the same pathname).
  useEffect(() => {
    // Replace each numeric path segment with ":id", e.g. /people/1 -> /people/:id.
    telemetry.trackPageView(pathname.replace(/\/\d+(?=\/|$)/g, '/:id'), pathname)
  }, [telemetry, pathname])
  return null
}
