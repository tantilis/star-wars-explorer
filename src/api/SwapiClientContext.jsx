// Supplies the SwapiClient to hooks through React context, so components never
// construct or import a concrete client (dependency inversion). The app root
// provides the HTTP client; tests can provide a fake.
//
// Layer: api. AppProviders.jsx (and test wrappers) render SwapiClientProvider;
// the data hooks in hooks/ call useSwapiClient(). Depends only on React.
//
// Context provider: like registering a service in Angular DI or an
// IServiceCollection; any component below it can inject the client with
// useSwapiClient().
import { createContext, use } from 'react'

// null default: rendering outside a provider is a bug, reported by the hook below.
/** @type {import('react').Context<import('./SwapiClient').SwapiClient | null>} */
const SwapiClientContext = createContext(null)

/**
 * Makes `client` available to every component rendered inside it.
 * @param {object} props
 * @param {import('./SwapiClient').SwapiClient} props.client the implementation to inject
 * @param {import('react').ReactNode} props.children the subtree that can use it
 */
export function SwapiClientProvider({ client, children }) {
  // React 19 lets a context object be rendered directly as its provider
  // (older code writes <SwapiClientContext.Provider value=...>).
  return <SwapiClientContext value={client}>{children}</SwapiClientContext>
}

// The provider and its hook belong together; fast refresh of this file is not a concern.
/**
 * Custom hook (a function whose name starts with "use" and calls other hooks)
 * returning the injected SwapiClient. Throws if no provider is above the caller,
 * so a missing provider fails loudly instead of as "cannot read property of null".
 * @returns {import('./SwapiClient').SwapiClient}
 */
// oxlint-disable-next-line react/only-export-components
export function useSwapiClient() {
  // use(Context) is React 19's equivalent of useContext(Context): it reads the
  // value from the nearest provider above this component.
  const client = use(SwapiClientContext)
  if (!client) throw new Error('useSwapiClient must be used within SwapiClientProvider')
  return client
}
