// Global test setup for Vitest, loaded before every test file (vite.config.js
// `test.setupFiles`). Test infrastructure, not an app layer. It wires up:
// - jest-dom matchers (toBeInTheDocument, toHaveFocus, ...) on Vitest's expect;
// - one MSW server that intercepts every fetch for the whole run; an unmocked
//   request fails the test, so no test can silently reach the real API;
// - the few browser APIs and page settings jsdom lacks.
// jsdom has no layout engine (no media queries, sizes or positions), so Vitest
// proves behavior and state → re-render; breakpoints and resizing are proven
// in Playwright (e2e/specs/breakpoints.spec.js, resize.spec.js).
import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './msw/server'

// findBy*/waitFor give up after 1 s by default. Under a loaded machine (or a
// slow CI runner) a whole-app render plus fetches can take longer, which made
// tests fail for timing alone; 3 s keeps them stable and still fails fast.
configure({ asyncUtilTimeout: 3000 })

// 'error' (MSW 3's name for v2's onUnhandledRequest) makes any request without
// a handler throw instead of passing through to the network.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  // Vitest globals are off, so Testing Library can't register its automatic
  // unmount; do it here so each test starts with an empty document.
  cleanup()
  // Drop handlers a test added with server.use(...), back to the defaults.
  server.resetHandlers()
})
afterAll(() => server.close())

// jsdom has no matchMedia (used for prefers-reduced-motion); default to
// "no preference" (tests can override it).
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })
}

// Mirror index.html, which sets these for the real page: axe checks the lang,
// and the title is what a page shows before PageHeading replaces it.
document.documentElement.lang = 'en'
document.title = 'Star Wars Explorer'
