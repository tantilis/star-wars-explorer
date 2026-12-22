// App-wide telemetry hooks (telemetry layer), used once by AppProviders:
// - every failed API query is tracked as an exception (URL and error kind only);
// - Core Web Vitals (LCP, INP, CLS) are tracked as metrics.
// Depends on the TanStack Query cache, the web-vitals library and the
// Telemetry contract; no component has to report these itself.
import { useEffect } from 'react'
import { onCLS, onINP, onLCP } from 'web-vitals'

/**
 * Custom hook that connects the query cache and the browser's performance
 * metrics to telemetry for as long as the calling component is mounted.
 * @param {import('@tanstack/react-query').QueryClient} queryClient the app's query cache
 * @param {import('./createTelemetry').Telemetry} telemetry where to report
 */
export function useTelemetryWiring(queryClient, telemetry) {
  // Subscribe to the query cache. subscribe() returns an unsubscribe function;
  // returning it from the effect makes it the cleanup, which React runs on
  // unmount or before re-running with new dependencies (like ngOnDestroy).
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        // The 'error' action fires once a query has finally failed, after its
        // retries; failed attempts that are retried are not reported.
        if (event.type !== 'updated' || event.action.type !== 'error') return
        const error = event.action.error
        // ApiError fields only: what failed and how, never response bodies or user input.
        telemetry.trackException(error, {
          source: 'api',
          kind: error.kind,
          status: error.status,
          url: error.url,
        })
      }),
    [queryClient, telemetry],
  )

  // Core Web Vitals. web-vitals reports each metric when its value is final
  // (or changes), and offers no way to unsubscribe, so this effect has no cleanup.
  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return // e.g. tests in jsdom
    const report = (metric) => telemetry.trackMetric(metric.name, metric.value)
    onLCP(report)
    onINP(report)
    onCLS(report)
  }, [telemetry])
}
