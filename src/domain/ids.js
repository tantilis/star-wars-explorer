// SWAPI links records by absolute URL, e.g. "https://swapi.info/api/people/1".
// These helpers read the kind ("people") and id ("1") back out of such a URL.
import { RESOURCE_KINDS } from './types'

/** Path segments of a URL, ignoring empty ones (so a trailing slash is harmless). */
function segments(url) {
  return url.split('/').filter(Boolean)
}

/** The record id: the last path segment. */
export function idFromUrl(url) {
  return segments(url).at(-1) ?? ''
}

/** The collection the URL points into, or null if it isn't a SWAPI record URL. */
export function kindFromUrl(url) {
  const kind = segments(url).at(-2) ?? ''
  return isResourceKind(kind) ? kind : null
}

/** Type guard: narrows an arbitrary string (e.g. a route param) to a ResourceKind. */
export function isResourceKind(value) {
  return RESOURCE_KINDS.includes(value)
}
