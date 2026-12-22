// App-wide settings in one place, so callers never hard-code them.
//
// Layer: shared configuration (no React). Read by api/httpSwapiClient.js (base
// URL and timeout) and app/AppProviders.jsx (telemetry). Like appsettings.json
// in .NET, except the values are fixed when Vite builds the bundle:
// import.meta.env holds the build mode and any VITE_-prefixed environment
// variables, replaced with literal values at build time.
export const config = {
  /** Live Star Wars API. Every page reads from here at runtime; nothing is bundled. */
  apiBaseUrl: 'https://swapi.info/api',
  /** Give up on a request after this long (the query layer may then retry). */
  requestTimeoutMs: 10_000,
  telemetry: {
    /** Development builds log telemetry to the console. */
    dev: import.meta.env.DEV,
    /** Set VITE_APPINSIGHTS_CONNECTION_STRING (e.g. in an untracked .env.local) to send to Application Insights. */
    connectionString: import.meta.env.VITE_APPINSIGHTS_CONNECTION_STRING,
  },
}
