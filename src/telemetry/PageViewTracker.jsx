// Tracks a page view whenever the route changes. Rendered after the page, so
// document.title has already been set by the page's heading.
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useTelemetry } from './TelemetryContext'

export function PageViewTracker() {
  const { pathname } = useLocation()
  const telemetry = useTelemetry()
  useEffect(() => {
    telemetry.trackPageView(document.title, pathname)
  }, [telemetry, pathname])
  return null
}
