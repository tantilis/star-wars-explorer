// Supplies the SwapiClient to hooks through React context, so components never
// construct or import a concrete client (dependency inversion). The app root
// provides the HTTP client; tests can provide a fake.
import { createContext, use, type ReactNode } from 'react'
import type { SwapiClient } from './SwapiClient'

const SwapiClientContext = createContext<SwapiClient | null>(null)

export function SwapiClientProvider({
  client,
  children,
}: {
  client: SwapiClient
  children: ReactNode
}) {
  return <SwapiClientContext value={client}>{children}</SwapiClientContext>
}

// The provider and its hook belong together; fast refresh of this file is not a concern.
// oxlint-disable-next-line react/only-export-components
export function useSwapiClient(): SwapiClient {
  const client = use(SwapiClientContext)
  if (!client) throw new Error('useSwapiClient must be used within SwapiClientProvider')
  return client
}
