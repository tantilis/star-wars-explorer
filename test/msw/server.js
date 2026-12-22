// One MSW server for the whole Vitest run (started in test/setup.js).
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)
