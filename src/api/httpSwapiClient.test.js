// Tests for the production HTTP client (api layer). MSW intercepts fetch at the
// network level and answers with the captured SWAPI fixtures, so the real
// client code runs unchanged; individual tests override a handler with
// server.use() to simulate failures, or inject a fetchFn to inspect the request.
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../test/msw/server'
import { swapiUrl } from '../../test/msw/handlers'
import { ApiError } from './errors'
import { createHttpSwapiClient } from './httpSwapiClient'
import { collection, films, fixture } from '../../test/fixtures'

const client = createHttpSwapiClient()

/** Await a promise that must reject, and return its ApiError. */
async function failure(promise) {
  const error = await promise.then(
    () => {
      throw new Error('expected the request to fail')
    },
    (e) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error
}

// Successful reads, every failure mapped to the right ApiError kind, and the request allowlist.
describe('createHttpSwapiClient', () => {
  it('gets all films', async () => {
    const films = await client.getFilms()
    expect(films).toHaveLength(6)
    expect(films.map((f) => f.title)).toContain('A New Hope')
  })

  it('gets one record by kind and id', async () => {
    const person = await client.getResource('people', '1')
    expect(person.name).toBe('Luke Skywalker')
  })

  it('gets a record by its SWAPI URL', async () => {
    const planet = await client.getByUrl('https://swapi.info/api/planets/1')
    expect(planet).toMatchObject({ name: 'Tatooine' })
  })

  it('gets a whole collection in one request', async () => {
    const requested = []
    const fetchFn = async (input) => {
      requested.push(String(input))
      return Response.json(collection('people'))
    }
    const people = await createHttpSwapiClient({ fetchFn }).getAll('people')
    expect(requested).toEqual(['https://swapi.info/api/people'])
    expect(people.map((p) => p.name)).toEqual(collection('people').map((p) => p.name))
  })

  it('leaves a malformed record out of a collection and keeps the rest', async () => {
    const [luke, ...rest] = collection('people')
    server.use(
      http.get(swapiUrl('/people'), () =>
        HttpResponse.json([{ ...luke, height: 172 }, { name: 'not a person' }, ...rest]),
      ),
    )
    const people = await client.getAll('people')
    expect(people.map((p) => p.name)).toEqual(rest.map((p) => p.name))
  })

  it('rejects a collection that is not a list as a parse error', async () => {
    server.use(http.get(swapiUrl('/people'), () => HttpResponse.json({ results: [] })))
    expect((await failure(client.getAll('people'))).kind).toBe('parse')
  })

  it('maps a 404 to a non-retryable not-found error', async () => {
    const error = await failure(client.getResource('people', '999'))
    expect(error.kind).toBe('http')
    expect(error.status).toBe(404)
    expect(error.isNotFound).toBe(true)
    expect(error.isRetryable).toBe(false)
    expect(error.url).toBe(swapiUrl('/people/999'))
  })

  it('maps a 500 to a retryable error', async () => {
    server.use(http.get(swapiUrl('/films'), () => new HttpResponse(null, { status: 500 })))
    const error = await failure(client.getFilms())
    expect(error.status).toBe(500)
    expect(error.isRetryable).toBe(true)
  })

  it('maps a network failure to a retryable network error', async () => {
    server.use(http.get(swapiUrl('/films'), () => HttpResponse.error()))
    const error = await failure(client.getFilms())
    expect(error.kind).toBe('network')
    expect(error.isRetryable).toBe(true)
  })

  it('maps invalid JSON to a parse error', async () => {
    server.use(http.get(swapiUrl('/films'), () => HttpResponse.text('{not json')))
    const error = await failure(client.getFilms())
    expect(error.kind).toBe('parse')
    expect(error.isRetryable).toBe(false)
  })

  it('times out a slow response', async () => {
    server.use(
      http.get(swapiUrl('/films'), async () => {
        await delay(500)
        return HttpResponse.json([])
      }),
    )
    const fast = createHttpSwapiClient({ timeoutMs: 50 })
    const error = await failure(fast.getFilms())
    expect(error.kind).toBe('timeout')
    // Not retried: the user has already waited the whole timeout.
    expect(error.isRetryable).toBe(false)
  })

  it('stops when the caller aborts', async () => {
    server.use(
      http.get(swapiUrl('/films'), async () => {
        await delay(500)
        return HttpResponse.json([])
      }),
    )
    const controller = new AbortController()
    const request = client.getFilms(controller.signal)
    controller.abort()
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('refuses URLs outside the API', async () => {
    const error = await failure(client.getByUrl('https://evil.example/api/people/1'))
    expect(error.isNotFound).toBe(true)
  })

  it('refuses URLs of unknown kinds', async () => {
    const error = await failure(client.getByUrl('https://swapi.info/api/wookiees/1'))
    expect(error.isNotFound).toBe(true)
  })

  it('uses the configured base URL', async () => {
    let requested = ''
    const fetchFn = async (input) => {
      requested = String(input)
      return Response.json(fixture('people', '1'))
    }
    await createHttpSwapiClient({ baseUrl: 'https://mirror.example/api', fetchFn }).getResource(
      'people',
      '1',
    )
    expect(requested).toBe('https://mirror.example/api/people/1')
  })

  it('rejects a response that does not match the schema as a parse error', async () => {
    server.use(http.get(swapiUrl('/people/1'), () => HttpResponse.json({ name: 'Luke' })))
    const error = await failure(client.getResource('people', '1'))
    expect(error.kind).toBe('parse')
  })

  it('rejects a films response that is not a list', async () => {
    server.use(http.get(swapiUrl('/films'), () => HttpResponse.json({ results: [] })))
    const error = await failure(client.getFilms())
    expect(error.kind).toBe('parse')
  })

  it('refuses non-numeric ids and foreign links without making a request', async () => {
    let requests = 0
    const counting = createHttpSwapiClient({
      fetchFn: async () => {
        requests++
        return Response.json({})
      },
    })
    const refused = [
      counting.getResource('people', '../films'),
      counting.getResource('people', '1 OR 1=1'),
      counting.getByUrl('https://swapi.info/api/people/1?x=y'),
      counting.getByUrl('https://swapi.info.evil.example/api/people/1'),
      counting.getByUrl('https://swapi.info/api/wookiees/1'),
      counting.getAll(
        /** @type {import('@/domain/types').ResourceKind} */ (/** @type {unknown} */ ('../films')),
      ),
    ]
    for (const request of refused) expect((await failure(request)).isNotFound).toBe(true)
    expect(requests).toBe(0)
  })

  it('sends no credentials or referrer', async () => {
    let init
    const fetchFn = async (_input, requestInit) => {
      init = requestInit
      return Response.json(films)
    }
    await createHttpSwapiClient({ fetchFn }).getFilms()
    expect(init?.credentials).toBe('omit')
    expect(init?.referrerPolicy).toBe('no-referrer')
  })

  it('only talks to an https API', () => {
    expect(() => createHttpSwapiClient({ baseUrl: 'http://swapi.info/api' })).toThrow(/https/)
  })
})

// Older browsers (Safari before 17.4, iOS 17.0–17.3) lack AbortSignal.any and
// AbortSignal.timeout. The client must not depend on them.
describe('without AbortSignal.any and AbortSignal.timeout', () => {
  afterEach(() => vi.unstubAllGlobals())

  /** Remove the two static helpers, as in those browsers. */
  function likeOldSafari() {
    class OldAbortSignal extends AbortSignal {}
    Object.defineProperty(OldAbortSignal, 'any', { value: undefined })
    Object.defineProperty(OldAbortSignal, 'timeout', { value: undefined })
    vi.stubGlobal('AbortSignal', OldAbortSignal)
  }

  it('still loads data', async () => {
    likeOldSafari()
    expect(await createHttpSwapiClient().getFilms()).toHaveLength(films.length)
  })

  it('still times out a slow response as a timeout error', async () => {
    likeOldSafari()
    server.use(
      http.get(swapiUrl('/films'), async () => {
        await delay(500)
        return HttpResponse.json([])
      }),
    )
    const error = await failure(createHttpSwapiClient({ timeoutMs: 50 }).getFilms())
    expect(error.kind).toBe('timeout')
  })

  it('still lets the caller cancel', async () => {
    likeOldSafari()
    const controller = new AbortController()
    const request = createHttpSwapiClient().getFilms(controller.signal)
    controller.abort()
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
  })
})

// Anything unexpected inside the client still reaches the app as an ApiError,
// so the retry rule and the error panel handle it.
describe('unexpected failures', () => {
  it('turns an unexpected exception into a network error', async () => {
    const broken = createHttpSwapiClient({
      fetchFn: () => {
        throw new TypeError('something the browser does not support')
      },
    })
    const error = await failure(broken.getFilms())
    expect(error.kind).toBe('network')
  })
})
