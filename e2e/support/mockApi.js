// Serves the Star Wars API from the same fixtures the Vitest suite uses, so the
// mocked end-to-end tests never depend on the network.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const fixtures = fileURLToPath(new URL('../../test/fixtures/', import.meta.url))
const films = JSON.parse(readFileSync(`${fixtures}films.json`, 'utf8'))

/** The JSON body for an API path like "/films" or "/people/1", or null if unknown. */
function lookup(path) {
  if (path === '/films') return films
  const [, kind, id] = path.match(/^\/(\w+)\/(\d+)$/) ?? []
  if (!kind) return null
  if (kind === 'films') return films.find((f) => f.url.endsWith(`/films/${id}`)) ?? null
  const file = `${fixtures}${kind}-${id}.json`
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

/**
 * Route every swapi.info request to the fixtures (404 for unknown records).
 * @param {import('@playwright/test').Page} page
 */
export async function mockApi(page) {
  await page.route('https://swapi.info/api/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '').replace(/\/$/, '')
    const body = lookup(path)
    return body
      ? route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } })
      : route.fulfill({
          status: 404,
          body: 'Not found',
          headers: { 'access-control-allow-origin': '*' },
        })
  })
}
