// A Telemetry that records every call, so tests can assert what was tracked.
// Test infrastructure: implements the telemetry/ layer's Telemetry contract
// and is injected through AppProviders' `telemetry` prop (see
// renderWithProviders.jsx), the same seam the real implementations use.

/**
 * Creates a recording Telemetry.
 * @returns {{ calls: { type: string, args: unknown[] }[], of: (type: string) => unknown[][] }
 *   & Record<'trackPageView' | 'trackEvent' | 'trackException' | 'trackMetric', Function>}
 *   the four tracking methods, every call in order, and of() to filter by type
 */
export function createFakeTelemetry() {
  const calls = []
  // One recorder per method: record('event') returns a function that logs its arguments.
  const record =
    (type) =>
    (...args) =>
      calls.push({ type, args })
  return {
    calls,
    trackPageView: record('pageView'),
    trackEvent: record('event'),
    trackException: record('exception'),
    trackMetric: record('metric'),
    /** Argument lists of one type of call, e.g. of('exception') → [[error, props], ...]. */
    of: (type) => calls.filter((c) => c.type === type).map((c) => c.args),
  }
}
