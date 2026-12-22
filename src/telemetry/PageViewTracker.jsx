// Tracks a page view whenever the route changes, named by route ("/films/:id")
// so views of every film group together; the full path goes along as the URI.
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useTelemetry } from './TelemetryContext'

export function PageViewTracker() {
  const { pathname } = useLocation()
  const telemetry = useTelemetry()
  useEffect(() => {
    telemetry.trackPageView(pathname.replace(/\/\d+(?=\/|$)/g, '/:id'), pathname)
  }, [telemetry, pathname])
  return null
}
