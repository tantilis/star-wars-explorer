// Knows whether the user has navigated inside the app yet. Pages use it to move
// focus to their heading after a navigation but not on the first page load.
// It latches: React Router gives the first history entry the key "default",
// and going Back to that entry brings the key back, so comparing keys alone
// would miss that navigation.
import { createContext, useContext, useState } from 'react'
import { useLocation } from 'react-router'

const HasNavigatedContext = createContext(false)

/** @param {{ children: import('react').ReactNode }} props */
export function NavigationStateProvider({ children }) {
  const { key } = useLocation()
  const [initialKey] = useState(key)
  const [navigated, setNavigated] = useState(false)
  // Adjusting state while rendering (React's documented pattern for this).
  if (!navigated && key !== initialKey) setNavigated(true)
  return (
    <HasNavigatedContext value={navigated || key !== initialKey}>{children}</HasNavigatedContext>
  )
}

/** True once any in-app navigation has happened. */
// oxlint-disable-next-line react/only-export-components
export function useHasNavigated() {
  return useContext(HasNavigatedContext)
}
