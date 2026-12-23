// Types only, for the type checker (npm run typecheck); no runtime code.
// Tells TanStack Query that every query error is an ApiError, which the
// SwapiClient contract guarantees (api/SwapiClient.js), so hooks can expose
// query.error as ApiError. TanStack's documented way to set the error type:
// tanstack.com/query/latest/docs/framework/react/typescript#registering-a-global-error
import type { ApiError } from './api/errors'

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
  }
}
