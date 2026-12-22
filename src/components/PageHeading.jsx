// The page's single h1. It also does the route-change accessibility work a
// single-page app has to do by hand:
// - sets document.title ("A New Hope — Star Wars Explorer");
// - after an in-app navigation (not the first page load), moves focus to the
//   heading so keyboard and screen-reader users start at the new content;
// - announces the new page title politely.
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { useAnnounce } from '@/a11y/Announcer'
import { useHasNavigated } from '@/a11y/NavigationState'
import { cn } from '@/lib/utils'

export const APP_NAME = 'Star Wars Explorer'

/**
 * @param {{ title: string, children?: import('react').ReactNode, busy?: boolean, className?: string,
 *   headingRef?: import('react').RefObject<HTMLHeadingElement | null> }} props
 *   headingRef lets the page move focus to its heading itself (e.g. after removing an item).
 */
export function PageHeading({ title, children, busy = false, className, headingRef }) {
  const ownRef = useRef(null)
  const ref = headingRef ?? ownRef
  const location = useLocation()
  const announce = useAnnounce()
  const navigated = useHasNavigated()

  useEffect(() => {
    document.title = `${title} — ${APP_NAME}`
  }, [title])

  useEffect(() => {
    if (navigated) ref.current?.focus()
  }, [navigated, location.key, ref])

  useEffect(() => {
    if (navigated && !busy) announce(title)
  }, [navigated, busy, title, announce])

  return (
    <h1
      ref={ref}
      tabIndex={-1}
      className={cn(
        'font-heading text-4xl leading-tight font-black outline-none [font-stretch:115%] sm:text-5xl',
        className,
      )}
    >
      {children ?? title}
    </h1>
  )
}
