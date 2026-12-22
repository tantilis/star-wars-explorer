// Whether the user asked the OS for less motion (WCAG 2.3.3). Re-renders if
// the setting changes while the app is open.
//
// Layer: shared UI helper (a custom hook). Used by components/OpeningCrawl.jsx
// to show the crawl as still text instead of scrolling it. Depends only on
// React and the browser's matchMedia.
import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Listen for changes to the media query. Returns the unsubscribe function,
 * which React calls when the component unmounts (the cleanup).
 */
function subscribe(onChange) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/**
 * Custom hook: true while the OS "reduce motion" setting is on.
 * @returns {boolean}
 */
export function usePrefersReducedMotion() {
  // useSyncExternalStore subscribes a component to a value owned outside React
  // (here the browser) and re-renders it whenever that value changes, like
  // binding to an observable in Angular.
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches)
}
