// Cache keys for TanStack Query. A record's key is its kind + id, so the same
// record is fetched once and shared by every screen that shows it (a character
// who appears in several films is downloaded once per session).
//
// A kind's whole collection (every person, every planet...) has one key per
// kind. The films list is simply the films collection, so the home page and a
// character's Films section share one entry.
//
// Layer: hooks. Used by useFilms, useResource, useResources and collections.js;
// keeping the keys in one place guarantees those hooks share cache entries. No
// dependencies.

/**
 * Key builders. A key is an array compared by value, like a composite
 * dictionary key: ['resource', 'people', '1'] always names the same entry.
 */
export const queryKeys = {
  collection: (kind) => ['collection', kind],
  resource: (kind, id) => ['resource', kind, id],
}
