// Supplies Telemetry through React context. Without a provider it is silent,
// so components can be rendered on their own (tests, storybooks) safely.
import { createContext, use } from 'react'
import { silentTelemetry } from './createTelemetry'

/** @type {import('react').Context<import('./createTelemetry').Telemetry>} */
export const TelemetryContext = createContext(silentTelemetry)

/** @returns {import('./createTelemetry').Telemetry} */
export function useTelemetry() {
  return use(TelemetryContext)
}
