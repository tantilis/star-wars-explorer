// One error type for every way a SWAPI request can fail, so the UI can decide
// what to say ("not found" vs "can't reach the archives") and the query layer
// can decide whether retrying makes sense.

/**
 * How a request failed:
 * - "http": the server answered with a non-2xx status
 * - "network": no answer at all (offline, DNS, CORS, connection reset)
 * - "timeout": no answer within the configured time
 * - "parse": answered 2xx but the body wasn't valid JSON or didn't match the schema
 * @typedef {'http' | 'network' | 'timeout' | 'parse'} ApiErrorKind
 */

export class ApiError extends Error {
  /** @type {ApiErrorKind} */
  kind
  /** @type {number | undefined} HTTP status, for "http" errors */
  status
  /** @type {string} the URL that failed */
  url

  /**
   * @param {ApiErrorKind} kind
   * @param {string} url
   * @param {number} [status]
   * @param {ErrorOptions} [options] e.g. { cause } — the underlying error
   */
  constructor(kind, url, status, options) {
    super(ApiError.describe(kind, status), options)
    this.name = 'ApiError'
    this.kind = kind
    this.url = url
    this.status = status
  }

  /** The record doesn't exist (bad id or bad link). */
  get isNotFound() {
    return this.kind === 'http' && this.status === 404
  }

  /** Worth trying again: the failure was transient (network, timeout, server error). */
  get isRetryable() {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      (this.kind === 'http' && (this.status ?? 0) >= 500)
    )
  }

  static describe(kind, status) {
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
