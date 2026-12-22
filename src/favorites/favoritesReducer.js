// Favorites state: a pure reducer, so every state change is a plain function
// that is easy to test and reason about (used with React's useReducer).
import { z } from 'zod'

/** Only films and characters can be favorited. */
export const favoriteSchema = z.object({
  url: z.url({ protocol: /^https$/ }),
  kind: z.enum(['films', 'people']),
  name: z.string().min(1),
})

/**
 * A starred record. The name is stored so the favorites page needs no request.
 * @typedef {import('zod').infer<typeof favoriteSchema>} Favorite
 */

/**
 * @typedef {{ type: 'add', favorite: Favorite }
 *   | { type: 'remove', url: string }
 *   | { type: 'clear' }} FavoritesAction
 */

/**
 * Pure state transition: returns the next list, never changes the old one.
 * @param {Favorite[]} state
 * @param {FavoritesAction} action
 * @returns {Favorite[]}
 */
export function favoritesReducer(state, action) {
  switch (action.type) {
    case 'add':
      return state.some((f) => f.url === action.favorite.url) ? state : [...state, action.favorite]
    case 'remove':
      return state.filter((f) => f.url !== action.url)
    case 'clear':
      return []
  }
}
