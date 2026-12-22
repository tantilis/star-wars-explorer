// The page's single h1. It also does the route-change accessibility work a
// single-page app has to do by hand (a full page load would do it for free):
// - sets document.title ("A New Hope — Star Wars Explorer");
// - after an in-app navigation (not the first page load), moves focus to the
//   heading so keyboard and screen-reader users start at the new content;
// - announces the new page title politely.
//
// Layer: components. Every page renders one. Depends on the a11y layer
// (useAnnounce, useHasNavigated) and react-router's location; it never knows
// how the announcer or navigation tracking work (dependency inversion via context).
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { useAnnounce } from '@/a11y/Announcer'
import { useHasNavigated } from '@/a11y/NavigationState'
import { cn } from '@/lib/utils'

/** The suffix of every document title. */
export const APP_NAME = 'Star Wars Explorer'

/**
 * The page's h1, plus title, focus and announcement handling on route changes.
 * @param {{ title: string, children?: import('react').ReactNode, busy?: boolean, className?: string,
 *   headingRef?: import('react').RefObject<HTMLHeadingElement | null>, focusRequest?: number }} props
 *   title: used for document.title, the announcement, and the heading text unless children are given.
 *   children: optional visible heading content when it should differ from `title`.
 *   busy: true while the page is still loading; the announcement waits until it is false.
 *   headingRef lets the page move focus to its heading itself (e.g. after removing an item).
 *   focusRequest: a counter the page increases to ask for focus (e.g. after
 *   Try again, whose button disappears once the data arrives). Any value above
 *   0 also focuses a heading that mounts later, such as the loaded page's.
 */
export function PageHeading({
  title,
  children,
  busy = false,
  className,
  headingRef,
  focusRequest = 0,
}) {
  // useRef: a mutable box that survives re-renders without causing one; passed
  // as ref={...} it holds the DOM element (like Angular's @ViewChild).
  const ownRef = useRef(null)
  // Use the page's ref if it gave one, so both can focus the same element.
  const ref = headingRef ?? ownRef
  const location = useLocation()
  const announce = useAnnounce()
  const navigated = useHasNavigated()

  // useEffect runs after React has updated the DOM; the array lists the values
  // it depends on, and it re-runs only when one of them changes.
  useEffect(() => {
    document.title = `${title} — ${APP_NAME}`
  }, [title])

  // location.key is new on every navigation, so focus moves even when the
  // title stays the same (e.g. a new search on the films page: the URL changes,
  // and focus moves to the heading so the new result count is read next).
  // focusRequest is in the dependencies so each new request focuses again.
  // A navigation that only records state in the URL (the film page's tab)
  // passes state { keepFocus: true }: focus stays on the control the user is on.
  const keepFocus = location.state?.keepFocus === true
  useEffect(() => {
    if ((navigated && !keepFocus) || focusRequest > 0) ref.current?.focus()
  }, [navigated, keepFocus, location.key, ref, focusRequest])

  // Announce only once the page has loaded, so "Loading film" is not read out
  // just before the real title.
  useEffect(() => {
    if (navigated && !busy) announce(title)
  }, [navigated, busy, title, announce])

  return (
    // tabIndex -1: focusable by script (above) but not a Tab stop.
    <h1
      ref={ref}
      tabIndex={-1}
      className={cn(
        'font-heading text-4xl leading-tight font-black outline-none [font-stretch:115%] sm:text-5xl',
        className,
      )}
    >
      {/* ?? : show children if given, else the title. */}
      {children ?? title}
    </h1>
  )
}
