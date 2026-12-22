// One MSW server for the whole Vitest run (started and reset in test/setup.js).
// setupServer patches Node's fetch, so requests are answered in-process by the
// handlers instead of going out to the network.
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/** The shared server; tests call server.use(...) to override a route for one test. */
export const server = setupServer(...handlers)
