// The page's single h1. It also does the route-change accessibility work a
// single-page app has to do by hand:
// - sets document.title ("A New Hope — Star Wars Explorer");
// - after an in-app navigation (not the first page load), moves focus to the
//   heading so keyboard and screen-reader users start at the new content;
// - announces the new page title politely.
import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useAnnounce } from '@/a11y/Announcer'
import { cn } from '@/lib/utils'

export const APP_NAME = 'Star Wars Explorer'

export interface PageHeadingProps {
  /** Used for document.title and the announcement. */
  title: string
  /** Heading content, if it should differ from the title. */
  children?: ReactNode
  /** True while the page is still loading (its real title isn't known yet). */
  busy?: boolean
  className?: string
}

export function PageHeading({ title, children, busy = false, className }: PageHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)
  const location = useLocation()
  const announce = useAnnounce()
  // React Router gives the first entry the key "default"; any later key means
  // the user navigated inside the app.
  const navigated = location.key !== 'default'

  useEffect(() => {
    document.title = `${title} — ${APP_NAME}`
  }, [title])

  useEffect(() => {
    if (navigated) ref.current?.focus()
  }, [navigated, location.key])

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
