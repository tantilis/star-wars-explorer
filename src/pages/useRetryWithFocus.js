// "Try again" that keeps keyboard focus on the page (WCAG 2.4.3).
//
// Layer: pages. Used by FilmsPage, FilmDetailPage and ResourceDetailPage with
// their ErrorPanel and PageHeading. The Try again button disappears once the
// data arrives, which would drop focus to <body>; instead each retry asks the
// page heading to take focus (PageHeading's focusRequest).
import { useState } from 'react'

/**
 * Wrap a query's retry so it also moves focus to the page heading.
 * @param {() => void} retry the query's retry function
 * @returns {{ focusRequest: number, retryAndFocus: () => void }}
 *   pass focusRequest to PageHeading, and retryAndFocus to ErrorPanel's onRetry
 */
export function useRetryWithFocus(retry) {
  // A counter rather than a boolean, so every click is a new request.
  const [focusRequest, setFocusRequest] = useState(0)
  return {
    focusRequest,
    retryAndFocus: () => {
      retry()
      setFocusRequest((n) => n + 1)
    },
  }
}
