// Global test setup for Vitest.
// - jest-dom matchers (toBeInTheDocument, ...)
// - MSW intercepts every fetch; an unmocked request fails the test, so no
//   test can silently reach the real API.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './msw/server'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())

// jsdom has no matchMedia; default to "no preference" (tests can override it).
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

// Mirror index.html, which sets these for the real page.
document.documentElement.lang = 'en'
document.title = 'Star Wars Explorer'
