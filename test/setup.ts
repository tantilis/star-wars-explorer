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
