// App-wide telemetry hooks, used once by AppProviders:
// - every failed API query is tracked as an exception (URL and error kind only);
// - Core Web Vitals (LCP, INP, CLS) are tracked as metrics.
import { useEffect } from 'react'
import { onCLS, onINP, onLCP } from 'web-vitals'

/**
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 * @param {import('./createTelemetry').Telemetry} telemetry
 */
export function useTelemetryWiring(queryClient, telemetry) {
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return
        const error = event.action.error
        telemetry.trackException(error, {
          source: 'api',
          kind: error.kind,
          status: error.status,
          url: error.url,
        })
      }),
    [queryClient, telemetry],
  )

  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return // e.g. tests in jsdom
    const report = (metric) => telemetry.trackMetric(metric.name, metric.value)
    onLCP(report)
    onINP(report)
    onCLS(report)
  }, [telemetry])
}
