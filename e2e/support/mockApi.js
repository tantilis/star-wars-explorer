// Serves the Star Wars API from the same fixtures the Vitest suite uses, so the
// mocked end-to-end tests never depend on the network. E2E support: Playwright
// intercepts the browser's requests with page.route and answers them here, so
// the production build runs unchanged (the equivalent of MSW for Vitest).
// This runs in Node, so it reads the JSON files from disk.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const fixtures = fileURLToPath(new URL('../../test/fixtures/', import.meta.url))
const films = JSON.parse(readFileSync(`${fixtures}films.json`, 'utf8'))

const KINDS = ['films', 'people', 'planets', 'starships', 'vehicles', 'species']

/**
 * Every captured record of one kind, in id order: what GET /<kind> (e.g.
 * /people) returns, the whole collection in one response.
 * @param {string} kind
 */
function collection(kind) {
  if (kind === 'films') return films
  return readdirSync(fixtures)
    .map((file) => file.match(new RegExp(`^${kind}-(\\d+)\\.json$`))?.[1])
    .filter(Boolean)
    .sort((a, b) => Number(a) - Number(b))
    .map((id) => JSON.parse(readFileSync(`${fixtures}${kind}-${id}.json`, 'utf8')))
}

/** The JSON body for an API path like "/films", "/people" or "/people/1", or null if unknown. */
function lookup(path) {
  const [, all] = path.match(/^\/(\w+)$/) ?? []
  if (all) return KINDS.includes(all) ? collection(all) : null
  // Only "/<kind>/<numeric id>" can be a record; anything else is unknown.
  const [, kind, id] = path.match(/^\/(\w+)\/(\d+)$/) ?? []
  if (!kind) return null
  if (kind === 'films') return films.find((f) => f.url.endsWith(`/films/${id}`)) ?? null
  const file = `${fixtures}${kind}-${id}.json`
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

/** The app is on localhost and the API on another origin, so every answer needs this. */
const cors = { 'access-control-allow-origin': '*' }

/**
 * Route every swapi.info request to the fixtures (404 for unknown records).
 * Call it before page.goto. A spec can route one URL differently afterwards:
 * the most recently registered matching route wins.
 * @param {import('@playwright/test').Page} page
 */
export async function mockApi(page) {
  await page.route('https://swapi.info/api/**', (route) => {
    // "https://swapi.info/api/people/1/" -> "/people/1"
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '').replace(/\/$/, '')
    const body = lookup(path)
    return body
      ? route.fulfill({ json: body, headers: cors })
      : route.fulfill({
          status: 404,
          body: 'Not found',
          headers: cors,
        })
  })
}

/**
 * Leave one record out of its kind's collection, so the app has to request it
 * on its own (the case of a record the collection didn't deliver). Call after
 * mockApi; a spec can then route the record's own URL to fail.
 * @param {import('@playwright/test').Page} page
 * @param {string} kind e.g. "people"
 * @param {string} id e.g. "2"
 */
export async function leaveOutOfCollection(page, kind, id) {
  await page.route(`https://swapi.info/api/${kind}`, (route) =>
    route.fulfill({
      json: collection(kind).filter((record) => !record.url.endsWith(`/${kind}/${id}`)),
      headers: cors,
    }),
  )
}
