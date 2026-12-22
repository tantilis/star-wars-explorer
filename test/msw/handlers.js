// MSW request handlers: a stand-in for swapi.info at the network level, so the
// real HTTP client (api/httpSwapiClient.js) runs unchanged in tests. Test
// infrastructure; registered by server.js. A test can override one route for
// itself with server.use(http.get(swapiUrl('/films'), ...)); setup.js resets
// the overrides after each test.
import { http, HttpResponse } from 'msw'
import { isResourceKind } from '@/domain/ids'
import { films, fixture } from '../fixtures'

/** The API base URL the handlers answer; matches config.apiBaseUrl. */
export const API = 'https://swapi.info/api'

/** Absolute SWAPI URL for a path, e.g. swapiUrl("/people/1"). */
export const swapiUrl = (path) => `${API}${path}`

/** SWAPI answers unknown records with an HTML 404 page, not JSON. */
const notFound = () => new HttpResponse('<h1>Not found</h1>', { status: 404 })

/** The default handlers: the film list, and any "/:kind/:id" record we have a fixture for. */
export const handlers = [
  http.get(swapiUrl('/films'), () => HttpResponse.json(films)),
  // ":kind" and ":id" are route parameters, as in an ASP.NET route template.
  http.get(swapiUrl('/:kind/:id'), ({ params }) => {
    const kind = String(params.kind)
    const record = isResourceKind(kind) ? fixture(kind, String(params.id)) : undefined
    return record ? HttpResponse.json(record) : notFound()
  }),
]
