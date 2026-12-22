import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../../test/msw/server'
import { swapiUrl } from '../../test/msw/handlers'
import { ApiError } from './errors'
import { createHttpSwapiClient } from './httpSwapiClient'

const client = createHttpSwapiClient()

/** Await a promise that must reject, and return its ApiError. */
async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => {
      throw new Error('expected the request to fail')
    },
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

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
    const planet = await client.getByUrl<'planets'>('https://swapi.info/api/planets/1')
    expect(planet.name).toBe('Tatooine')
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
    expect(error.isRetryable).toBe(true)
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
    const fetchFn: typeof fetch = async (input) => {
      requested = String(input)
      return Response.json({ name: 'Luke Skywalker' })
    }
    await createHttpSwapiClient({ baseUrl: 'https://mirror.example/api', fetchFn }).getResource(
      'people',
      '1',
    )
    expect(requested).toBe('https://mirror.example/api/people/1')
  })
})
