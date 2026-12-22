// Serves the Star Wars API from the same fixtures the Vitest suite uses, so the
// mocked end-to-end tests never depend on the network. E2E support: Playwright
// intercepts the browser's requests with page.route and answers them here, so
// the production build runs unchanged (the equivalent of MSW for Vitest).
// This runs in Node, so it reads the JSON files from disk.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const fixtures = fileURLToPath(new URL('../../test/fixtures/', import.meta.url))
const films = JSON.parse(readFileSync(`${fixtures}films.json`, 'utf8'))

/** The JSON body for an API path like "/films" or "/people/1", or null if unknown. */
function lookup(path) {
  if (path === '/films') return films
  // Only "/<kind>/<numeric id>" can be a record; anything else is unknown.
  const [, kind, id] = path.match(/^\/(\w+)\/(\d+)$/) ?? []
  if (!kind) return null
  if (kind === 'films') return films.find((f) => f.url.endsWith(`/films/${id}`)) ?? null
  const file = `${fixtures}${kind}-${id}.json`
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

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
    // The app is on localhost and the API on another origin, so every answer
    // needs a CORS header or the browser would block it.
    return body
      ? route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } })
      : route.fulfill({
          status: 404,
          body: 'Not found',
          headers: { 'access-control-allow-origin': '*' },
        })
  })
}
