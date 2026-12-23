// Types only, for the type checker (npm run typecheck); no runtime code.
// What the end-to-end specs add to the page's window inside page.evaluate()
// and addInitScript(), and Chromium's layout-shift entries, which the DOM
// types don't include yet.

interface Window {
  /** Set by markPage() (reactive and resize specs); still true later means no reload happened. */
  __sameDocument?: boolean
  /** Every CSP violation the browser reported (security.spec.js). */
  __cspViolations?: string[]
}

/** One layout shift, from the Layout Instability API (Chromium only). */
interface LayoutShift extends PerformanceEntry {
  /** How much of the viewport moved, weighted by distance. */
  value: number
  /** Whether a click, tap or key press came just before (such shifts don't count). */
  hadRecentInput: boolean
}
