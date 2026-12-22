// Telemetry: page views, events, exceptions and metrics, behind one small
// contract so the app never depends on a vendor SDK directly (dependency
// inversion, like SwapiClient). Which implementation is used is decided by
// configuration:
// - a connection string is set  -> Azure Application Insights
// - development, no connection  -> console.debug (see what would be sent)
// - production, no connection   -> silent
// Only technical data is ever tracked: routes, error kinds and URLs of the
// public API, counts and flags. Never search text or anything personal.

/**
 * @typedef {object} Telemetry
 * @property {string} name which implementation this is
 * @property {(name: string, path: string) => void} trackPageView
 * @property {(name: string, properties?: Record<string, unknown>) => void} trackEvent
 * @property {(error: Error, properties?: Record<string, unknown>) => void} trackException
 * @property {(name: string, value: number) => void} trackMetric
 */

/** The methods every Telemetry must provide (used by the contract test). */
export const TELEMETRY_METHODS = ['trackPageView', 'trackEvent', 'trackException', 'trackMetric']

const noop = () => {}

/** @type {Telemetry} */
export const silentTelemetry = {
  name: 'silent',
  trackPageView: noop,
  trackEvent: noop,
  trackException: noop,
  trackMetric: noop,
}

/** @returns {Telemetry} */
function createConsoleTelemetry() {
  const log =
    (type) =>
    (...args) =>
      console.debug(`[telemetry] ${type}`, ...args)
  return {
    name: 'console',
    trackPageView: log('pageView'),
    trackEvent: log('event'),
    trackException: log('exception'),
    trackMetric: log('metric'),
  }
}

/**
 * Azure Application Insights. The SDK is downloaded only when telemetry is
 * actually configured (dynamic import), so it costs nothing otherwise, and a
 * failure to load it never affects the app.
 * @param {string} connectionString
 * @returns {Telemetry}
 */
function createApplicationInsightsTelemetry(connectionString) {
  let sdk = null
  const load = () =>
    (sdk ??= import('@microsoft/applicationinsights-web').then(({ ApplicationInsights }) => {
      const appInsights = new ApplicationInsights({
        config: { connectionString, disableCookiesUsage: true, enableAutoRouteTracking: false },
      })
      appInsights.loadAppInsights()
      return appInsights
    }))
  const send = (fn) => void load().then(fn, noop)
  return {
    name: 'applicationInsights',
    trackPageView: (name, path) => send((ai) => ai.trackPageView({ name, uri: path })),
    trackEvent: (name, properties) => send((ai) => ai.trackEvent({ name }, properties)),
    trackException: (error, properties) =>
      send((ai) => ai.trackException({ exception: error }, properties)),
    trackMetric: (name, value) => send((ai) => ai.trackMetric({ name, average: value })),
  }
}

/**
 * @param {{ dev: boolean, connectionString?: string }} options
 * @returns {Telemetry}
 */
export function createTelemetry({ dev, connectionString }) {
  if (connectionString) return createApplicationInsightsTelemetry(connectionString)
  return dev ? createConsoleTelemetry() : silentTelemetry
}
