// One error type for every way a SWAPI request can fail, so the UI can decide
// what to say ("not found" vs "can't reach the archives") and the query layer
// can decide whether retrying makes sense.
//
// Layer: api. Thrown by the SwapiClient implementations (and the test fake),
// read by hooks/queryClient.js (retry rule) and by the pages' error panels.
// No dependencies. Like a custom exception type in C#: callers branch on its
// properties instead of parsing messages.

/**
 * How a request failed:
 * - "http": the server answered with a non-2xx status
 * - "network": no answer at all (offline, DNS, CORS, connection reset)
 * - "timeout": no answer within the configured time
 * - "parse": answered 2xx but the body wasn't valid JSON or didn't match the schema
 * @typedef {'http' | 'network' | 'timeout' | 'parse'} ApiErrorKind
 */

/**
 * A failed SWAPI request. The message is user-facing text built from the kind;
 * the original error (if any) is kept as `cause` for logging.
 */
export class ApiError extends Error {
  /** @type {ApiErrorKind} */
  kind
  /** @type {number | undefined} HTTP status, for "http" errors */
  status
  /** @type {string} the URL that failed */
  url

  /**
   * @param {ApiErrorKind} kind how the request failed
   * @param {string} url the URL that was requested (or refused)
   * @param {number} [status] HTTP status, when the server answered
   * @param {ErrorOptions} [options] e.g. { cause }, the underlying error
   */
  constructor(kind, url, status, options) {
    super(ApiError.describe(kind, status), options)
    // Subclasses inherit name "Error"; set it so logs and tests can tell this one apart.
    this.name = 'ApiError'
    this.kind = kind
    this.url = url
    this.status = status
  }

  /**
   * The record doesn't exist (bad id or bad link). The HTTP client also uses a
   * 404 for requests it refuses to send, so those read as "not found" too.
   */
  get isNotFound() {
    return this.kind === 'http' && this.status === 404
  }

  /**
   * Worth retrying automatically: the failure was transient (network error,
   * server error). The single source of truth for hooks/queryClient.js.
   * Not 4xx or parse errors (the same request would fail the same way), and not
   * timeouts: the user has already waited the whole timeout (10 s), and two
   * more attempts would mean half a minute of loading. The page's Try again
   * button still lets the user retry any of them by hand.
   */
  get isRetryable() {
    return this.kind === 'network' || (this.kind === 'http' && (this.status ?? 0) >= 500)
  }

  /**
   * The user-facing message for a failure.
   * @param {ApiErrorKind} kind
   * @param {number} [status]
   * @returns {string}
   */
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
