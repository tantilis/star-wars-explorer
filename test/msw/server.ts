// One MSW server for the whole Vitest run (started in test/setup.ts).
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)
