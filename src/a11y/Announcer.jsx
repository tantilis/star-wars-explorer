// A polite screen-reader announcer (WCAG 4.1.3 status messages). Pages call
// announce("A New Hope") after navigating; the text goes into a visually
// hidden live region that screen readers read out without moving focus.
//
// Layer: a11y. AnnouncerProvider is mounted once in app/AppProviders.jsx;
// PageHeading calls useAnnounce(). Depends only on React.
// Dependency inversion: callers get an announce(text) function from context and
// never touch the live region's DOM themselves.
import { createContext, use, useState } from 'react'

// The default value is a no-op, so a component rendered without the provider
// (e.g. in an isolated component test) can still call announce() safely.
/** @type {import('react').Context<(message: string) => void>} */
const AnnouncerContext = createContext(() => {})

/**
 * Owns the single live region for the app and shares a setter for its text.
 * Context provider: like registering a service in Angular DI or an
 * IServiceCollection; anything below can get it with useAnnounce().
 * @param {{ children: import('react').ReactNode }} props
 */
export function AnnouncerProvider({ children }) {
  // useState: a value that survives re-renders; calling setMessage re-renders
  // this component with the new text (like a field plus change detection).
  const [message, setMessage] = useState('')
  return (
    // React 19 renders a context object directly as its provider.
    <AnnouncerContext value={setMessage}>
      {children}
      {/* aria-live="polite": read out when the text changes, after current speech.
          aria-atomic: read the whole message, not just the changed part.
          sr-only: hidden visually, still in the accessibility tree. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="announcer">
        {message}
      </div>
    </AnnouncerContext>
  )
}

/**
 * Custom hook returning announce(text), which puts text in the live region.
 * Announcing the same text twice in a row says nothing the second time: the
 * state doesn't change, so the DOM doesn't either.
 * @returns {(message: string) => void}
 */
// The provider and its hook belong together; fast refresh of this file is not a concern.
// oxlint-disable-next-line react/only-export-components
export function useAnnounce() {
  // use(Context): reads the nearest provider's value (like constructor injection).
  return use(AnnouncerContext)
}
