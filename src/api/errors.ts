// One error type for every way a SWAPI request can fail, so the UI can decide
// what to say ("not found" vs "can't reach the archives") and the query layer
// can decide whether retrying makes sense.

export type ApiErrorKind =
  | 'http' // the server answered with a non-2xx status
  | 'network' // no answer at all (offline, DNS, CORS, connection reset)
  | 'timeout' // no answer within the configured time
  | 'parse' // answered 2xx but the body wasn't valid JSON

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  readonly url: string

  constructor(kind: ApiErrorKind, url: string, status?: number, options?: ErrorOptions) {
    super(ApiError.describe(kind, status), options)
    this.name = 'ApiError'
    this.kind = kind
    this.url = url
    this.status = status
  }

  /** The record doesn't exist (bad id or bad link). */
  get isNotFound(): boolean {
    return this.kind === 'http' && this.status === 404
  }

  /** Worth trying again: the failure was transient (network, timeout, server error). */
  get isRetryable(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      (this.kind === 'http' && (this.status ?? 0) >= 500)
    )
  }

  private static describe(kind: ApiErrorKind, status?: number): string {
    switch (kind) {
      case 'http':
        return `The Star Wars API answered with status ${status}.`
      case 'network':
        return 'Could not reach the Star Wars API.'
      case 'timeout':
        return 'The Star Wars API took too long to answer.'
      case 'parse':
        return 'The Star Wars API sent a response we could not read.'
    }
  }
}
