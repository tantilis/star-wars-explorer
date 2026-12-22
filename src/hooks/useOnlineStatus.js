// Whether the browser is online, as TanStack Query sees it.
//
// Layer: hooks. Used by components/AppShell.jsx for the offline banner.
// TanStack's onlineManager listens to the browser's online/offline events, and
// it is what pauses queries while offline (fetchStatus "paused") and resumes
// them when the connection returns. Reading the same source means the banner
// is shown exactly while queries are paused.
import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

/**
 * True while online. Re-renders the caller when the connection changes.
 * @returns {boolean}
 */
export function useOnlineStatus() {
  // useSyncExternalStore: subscribe React to a value that lives outside React
  // (like binding to an event source in Angular with an Observable).
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  )
}
