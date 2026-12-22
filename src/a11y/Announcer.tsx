// A polite screen-reader announcer (WCAG 4.1.3 status messages). Pages call
// announce("A New Hope") after navigating; the text goes into a visually
// hidden live region that screen readers read out without moving focus.
import { createContext, use, useState, type ReactNode } from 'react'

const AnnouncerContext = createContext<(message: string) => void>(() => {})

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  return (
    <AnnouncerContext value={setMessage}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="announcer">
        {message}
      </div>
    </AnnouncerContext>
  )
}

// The provider and its hook belong together; fast refresh of this file is not a concern.
// oxlint-disable-next-line react/only-export-components
export function useAnnounce(): (message: string) => void {
  return use(AnnouncerContext)
}
