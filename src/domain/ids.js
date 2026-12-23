// SWAPI links records by absolute URL, e.g. "https://swapi.info/api/people/1".
// These helpers read the kind ("people") and id ("1") back out of such a URL.
//
// Layer: domain (pure functions, no React). Used by the HTTP client (link
// allowlist), the hooks (cache keys for linked records), pages and components
// (route params, in-app links). Depends only on RESOURCE_KINDS in types.js.
import { RESOURCE_KINDS } from './types'

/** Path segments of a URL, ignoring empty ones (so a trailing slash is harmless). */
function segments(url) {
  return url.split('/').filter(Boolean)
}

/**
 * The record id: the last path segment ("…/people/1" -> "1").
 * Does not check that it is numeric; the HTTP client does that before any request.
 * @param {string} url
 * @returns {string} the id, or '' for an empty URL
 */
export function idFromUrl(url) {
  return segments(url).at(-1) ?? ''
}

/**
 * The collection the URL points into ("…/people/1" -> "people").
 * Only checks the second-to-last segment, not the host; the HTTP client
 * compares the whole URL against its base URL before following a link.
 * @param {string} url
 * @returns {import('./types').ResourceKind | null} null if it isn't a known kind
 */
export function kindFromUrl(url) {
  const kind = segments(url).at(-2) ?? ''
  return isResourceKind(kind) ? kind : null
}

/**
 * Type guard: narrows an arbitrary string (e.g. a route param) to a ResourceKind.
 * @param {string} value
 * @returns {value is import('./types').ResourceKind} true if it is one of the six SWAPI kinds
 */
export function isResourceKind(value) {
  // some() rather than includes(): includes() on a ResourceKind[] only accepts
  // values already known to be kinds, which is what this function checks.
  return RESOURCE_KINDS.some((kind) => kind === value)
}
