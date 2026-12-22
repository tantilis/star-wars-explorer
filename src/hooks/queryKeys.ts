// Cache keys for TanStack Query. A record's key is its kind + id, so the same
// record is fetched once and shared by every screen that shows it (a character
// who appears in several films is downloaded once per session).
import type { ResourceKind } from '@/domain/types'

export const queryKeys = {
  films: () => ['films'] as const,
  resource: (kind: ResourceKind, id: string) => ['resource', kind, id] as const,
}
