// Knows whether the user has navigated inside the app yet. Pages use it to move
// focus to their heading after a navigation but not on the first page load
// (on a full page load the browser already starts at the top of the document,
// where the skip link is; moving focus then would skip it).
// It latches: React Router gives the first history entry the key "default",
// and going Back to that entry brings the key back, so comparing keys alone
// would miss that navigation.
//
// Layer: a11y. The provider wraps the routed layout in app/routes.jsx (it needs
// the router's location); PageHeading reads useHasNavigated(). Depends on
// React and react-router only.
import { createContext, useContext, useState } from 'react'
import { useLocation } from 'react-router'

const HasNavigatedContext = createContext(false)

/**
 * Provides "has the user navigated yet?" to everything below it.
 * @param {{ children: import('react').ReactNode }} props
 */
export function NavigationStateProvider({ children }) {
  // Every history entry has its own key; a new key means a new navigation.
  const { key } = useLocation()
  // useState with a value nobody updates: the key seen on first render, kept for
  // the provider's lifetime (like a readonly field set in a constructor).
  const [initialKey] = useState(key)
  const [navigated, setNavigated] = useState(false)
  // Adjusting state while rendering (React's documented pattern for this): it
  // avoids a useEffect and the extra render pass where the value would be wrong.
  if (!navigated && key !== initialKey) setNavigated(true)
  return (
    // The "||" gives the right answer in this same render, before the state
    // update above has been applied.
    <HasNavigatedContext value={navigated || key !== initialKey}>{children}</HasNavigatedContext>
  )
}

/**
 * Custom hook: true once any in-app navigation has happened, false on the
 * first page load (and outside a NavigationStateProvider).
 * @returns {boolean}
 */
// oxlint-disable-next-line react/only-export-components
export function useHasNavigated() {
  // useContext: reads the nearest provider's value (like constructor injection).
  return useContext(HasNavigatedContext)
}
