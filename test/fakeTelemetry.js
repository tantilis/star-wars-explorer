// A Telemetry that records every call, so tests can assert what was tracked.
export function createFakeTelemetry() {
  const calls = []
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
    /** Calls of one type, e.g. of('exception'). */
    of: (type) => calls.filter((c) => c.type === type).map((c) => c.args),
  }
}
