// Supplies the SwapiClient to hooks through React context, so components never
// construct or import a concrete client (dependency inversion). The app root
// provides the HTTP client; tests can provide a fake.
import { createContext, use } from 'react'

/** @type {import('react').Context<import('./SwapiClient').SwapiClient | null>} */
const SwapiClientContext = createContext(null)

export function SwapiClientProvider({ client, children }) {
  return <SwapiClientContext value={client}>{children}</SwapiClientContext>
}

// The provider and its hook belong together; fast refresh of this file is not a concern.
// oxlint-disable-next-line react/only-export-components
export function useSwapiClient() {
  const client = use(SwapiClientContext)
  if (!client) throw new Error('useSwapiClient must be used within SwapiClientProvider')
  return client
}
