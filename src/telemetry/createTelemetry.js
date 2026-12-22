// Telemetry (telemetry layer, optional): page views, events, exceptions and
// metrics, behind one small contract so the app never depends on a vendor SDK
// directly (dependency inversion, like SwapiClient). AppProviders creates one
// and supplies it through TelemetryContext; callers only see the contract.
// Which implementation is used is decided by configuration (config.telemetry):
// - a connection string is set  -> Azure Application Insights
// - development, no connection  -> console.debug (see what would be sent)
// - production, no connection   -> silent
// Only technical data is ever tracked: routes, error kinds and URLs of the
// public API, counts and flags. Never search text or anything personal.

/**
 * The telemetry contract, like a C# interface. Every method is fire-and-forget:
 * it returns nothing and never throws, so tracking can never break the app.
 * @typedef {object} Telemetry
 * @property {string} name which implementation this is
 * @property {(name: string, path: string) => void} trackPageView name: the route pattern; path: the actual path
 * @property {(name: string, properties?: Record<string, unknown>) => void} trackEvent a named user action with flags
 * @property {(error: Error, properties?: Record<string, unknown>) => void} trackException
 * @property {(name: string, value: number) => void} trackMetric a measurement, e.g. a Web Vital
 */

/** The methods every Telemetry must provide (used by the contract test). */
export const TELEMETRY_METHODS = ['trackPageView', 'trackEvent', 'trackException', 'trackMetric']

const noop = () => {}

/**
 * Does nothing. Used in production without a connection string, and as the
 * context default so components work without a provider (e.g. in tests).
 * @type {Telemetry}
 */
export const silentTelemetry = {
  name: 'silent',
  trackPageView: noop,
  trackEvent: noop,
  trackException: noop,
  trackMetric: noop,
}

/**
 * Logs every call with console.debug, for development.
 * @returns {Telemetry}
 */
function createConsoleTelemetry() {
  // A function that returns a logger for one call type, e.g. log('event').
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
  // The SDK promise, created on the first call and reused after that.
  let sdk = null
  // import() loads the SDK as a separate chunk at runtime. Cookies are off and
  // automatic route tracking is off (PageViewTracker sends page views itself).
  const load = () =>
    (sdk ??= import('@microsoft/applicationinsights-web').then(({ ApplicationInsights }) => {
      const appInsights = new ApplicationInsights({
        config: { connectionString, disableCookiesUsage: true, enableAutoRouteTracking: false },
      })
      appInsights.loadAppInsights()
      return appInsights
    }))
  // Each call waits for the SDK, then runs. If the SDK fails to load, the call
  // is dropped (noop) instead of surfacing an error.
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
 * Picks the implementation for this environment (see the rules at the top).
 * @param {{ dev: boolean, connectionString?: string }} options usually config.telemetry
 * @returns {Telemetry}
 */
export function createTelemetry({ dev, connectionString }) {
  if (connectionString) return createApplicationInsightsTelemetry(connectionString)
  return dev ? createConsoleTelemetry() : silentTelemetry
}
