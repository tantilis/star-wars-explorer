// Favorites state transitions (favorites layer): the Favorite schema and a pure
// reducer. FavoritesContext runs it with React's useReducer; favoritesStore
// reuses the schema to validate what it reads back. Depends only on zod.
//
// A reducer is a pure function (state, action) => nextState, the same idea as
// an NgRx/Redux reducer. Being pure, every change is easy to test and replay.
import { z } from 'zod'
import { config } from '@/config'

/** Longest name kept; real names are under 40 characters. */
const MAX_NAME_LENGTH = 200

/**
 * A SWAPI film or character URL, e.g. "https://swapi.info/api/films/1": the
 * API's own base URL, then the kind (captured) and a numeric id.
 */
const RECORD_URL = new RegExp(
  `^${config.apiBaseUrl.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}/(films|people)/\\d+/?$`,
)

/**
 * Shape of one favorite. Favorites come back from localStorage, which anyone
 * can edit, so this is strict: only films and characters, only a URL that is
 * exactly a SWAPI record of that kind (no other site, no `javascript:` link,
 * no path tricks), and a name of sensible length.
 */
export const favoriteSchema = z
  .object({
    url: z.string().regex(RECORD_URL),
    kind: z.enum(['films', 'people']),
    name: z.string().min(1).max(MAX_NAME_LENGTH),
  })
  // The kind must be the one in the URL, so a link can't claim to be a film.
  .refine((favorite) => RECORD_URL.exec(favorite.url)?.[1] === favorite.kind, {
    message: 'The kind does not match the link.',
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
 * @param {readonly Favorite[]} state the current favorites, in the order they were added; readonly:
 *   the reducer never changes it
 * @param {FavoritesAction} action
 * @returns {readonly Favorite[]} the next favorites (the same array when nothing changed)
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
