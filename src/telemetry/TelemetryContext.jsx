// Supplies Telemetry through React context (telemetry layer). AppProviders
// provides the configured implementation; FilmsPage, FavoriteToggle,
// ErrorBoundary and PageViewTracker read it. Without a provider it is silent,
// so components can be rendered on their own (tests, storybooks) safely.
// Dependency inversion: callers depend on the Telemetry contract, never on a
// vendor SDK.
import { createContext, use } from 'react'
import { silentTelemetry } from './createTelemetry'

/**
 * The context itself; render <TelemetryContext value={telemetry}> to provide one
 * (React 19: the context object is the provider). Defaults to silentTelemetry.
 * @type {import('react').Context<import('./createTelemetry').Telemetry>}
 */
export const TelemetryContext = createContext(silentTelemetry)

/**
 * Custom hook: the nearest provided Telemetry, or the silent one if there is none.
 * @returns {import('./createTelemetry').Telemetry}
 */
export function useTelemetry() {
  // use(Context) reads a context (React 19; same as useContext here).
  return use(TelemetryContext)
}
