// MSW request handlers: a stand-in for swapi.info at the network level, so the
// real HTTP client runs unchanged in tests.
import { http, HttpResponse } from 'msw'
import { isResourceKind } from '@/domain/ids'
import { films, fixture } from '../fixtures'

export const API = 'https://swapi.info/api'

/** Absolute SWAPI URL for a path, e.g. swapiUrl("/people/1"). */
export const swapiUrl = (path: string) => `${API}${path}`

/** SWAPI answers unknown records with an HTML 404 page, not JSON. */
const notFound = () => new HttpResponse('<h1>Not found</h1>', { status: 404 })

export const handlers = [
  http.get(swapiUrl('/films'), () => HttpResponse.json(films)),
  http.get(swapiUrl('/:kind/:id'), ({ params }) => {
    const kind = String(params.kind)
    const record = isResourceKind(kind) ? fixture(kind, String(params.id)) : undefined
    return record ? HttpResponse.json(record as object) : notFound()
  }),
]
