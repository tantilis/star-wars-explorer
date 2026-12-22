// Cache keys for TanStack Query. A record's key is its kind + id, so the same
// record is fetched once and shared by every screen that shows it (a character
// who appears in several films is downloaded once per session).

export const queryKeys = {
  films: () => ['films'],
  resource: (kind, id) => ['resource', kind, id],
}
