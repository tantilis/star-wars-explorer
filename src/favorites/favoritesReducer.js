// Favorites state transitions (favorites layer): the Favorite schema and a pure
// reducer. FavoritesContext runs it with React's useReducer; favoritesStore
// reuses the schema to validate what it reads back. Depends only on zod.
//
// A reducer is a pure function (state, action) => nextState, the same idea as
// an NgRx/Redux reducer. Being pure, every change is easy to test and replay.
import { z } from 'zod'

/**
 * Shape of one favorite. Only films and characters can be favorited, and only
 * https URLs are accepted, so a tampered localStorage value can't inject a
 * `javascript:` link into the page.
 */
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
 * Every change the reducer understands (a discriminated union on `type`).
 * @typedef {{ type: 'add', favorite: Favorite }
 *   | { type: 'remove', url: string }
 *   | { type: 'clear' }} FavoritesAction
 */

/**
 * Pure state transition: returns the next list, never changes the old one.
 * Immutability matters because React compares old and new state by reference:
 * a mutated array is the same object, so React would skip the re-render and
 * the save. Hence the spread ([...state, x]) and filter, which build new arrays.
 * @param {Favorite[]} state the current favorites, in the order they were added
 * @param {FavoritesAction} action
 * @returns {Favorite[]} the next favorites (the same array when nothing changed)
 */
export function favoritesReducer(state, action) {
  switch (action.type) {
    case 'add':
      // Adding an existing URL returns the same array: no change, no re-render.
      return state.some((f) => f.url === action.favorite.url) ? state : [...state, action.favorite]
    case 'remove':
      return state.filter((f) => f.url !== action.url)
    case 'clear':
      return []
    default:
      // An unknown action changes nothing (returning undefined would wipe the state).
      return state
  }
}
