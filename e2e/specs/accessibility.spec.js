// End-to-end accessibility: axe scans of every page and state in a real
// browser, tagged for Section 508 and WCAG 2.2 AA. Expected: zero violations of
// any impact. The API is served from test/fixtures by Playwright's page.route
// (support/mockApi.js), against the production build.
import { expect, test } from '@playwright/test'
import { FilmDetailPage } from '../pages/FilmDetailPage'
import { FilmsPage } from '../pages/FilmsPage'
import { axeViolations } from '../support/axe'
import { settled } from '../support/layout'
import { mockApi } from '../support/mockApi'

// Every test starts with the API mocked; a test can add its own route on top.
test.beforeEach(async ({ page }) => mockApi(page))

test('films list', async ({ page }) => {
  await new FilmsPage(page).goto()
  await expect(page.getByRole('list', { name: 'Films' })).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test('films list while loading', async ({ page }) => {
  // Hold the films request for 3 s, then hand it to mockApi (fallback), so the
  // loading state stays on screen long enough to scan.
  await page.route('https://swapi.info/api/films', async (route) => {
    await new Promise((r) => setTimeout(r, 3000))
    await route.fallback()
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Loading films')
  expect(await axeViolations(page)).toEqual([])
})

test('search with no results, and with invalid years', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await films.search('zzz')
  await expect(page.getByText('No films match “zzz”')).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await films.fromYear.fill('1900')
  await films.searchButton.click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

// One test per relation tab (a loop generates tests, like [TestCase] rows in NUnit).
for (const tab of ['Characters', 'Planets', 'Starships', 'Vehicles', 'Species']) {
  test(`film detail, ${tab} tab`, async ({ page }) => {
    const film = new FilmDetailPage(page)
    await film.goto(2)
    await film.tab(tab).click()
    await expect(page.getByRole('tabpanel')).toBeVisible()
    // Wait for the tab's records to finish loading, so the scan sees the final markup.
    await page.waitForLoadState('networkidle')
    expect(await axeViolations(page)).toEqual([])
  })
}

test('character sheet open', async ({ page }) => {
  const film = new FilmDetailPage(page)
  await film.goto(1)
  await film.openCharacter('Luke Skywalker')
  await expect(film.sheet).toContainText('172 cm')
  // Let the sheet and its overlay finish animating in: mid-fade, axe measures
  // half-transparent colors and reports false contrast failures (seen on WebKit).
  await settled(page.locator('body'))
  expect(await axeViolations(page)).toEqual([])
})

for (const path of ['/people/1', '/planets/1', '/starships/12', '/vehicles/14', '/species/2']) {
  test(`resource page ${path}`, async ({ page }) => {
    await page.goto(path)
    // The h1 reads "Loading…" until the record arrives.
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/Loading/)
    await page.waitForLoadState('networkidle')
    expect(await axeViolations(page)).toEqual([])
  })
}

test('favorites, empty and with items', async ({ page }) => {
  await page.goto('/favorites')
  await expect(page.getByText('No favorites yet')).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await new FilmsPage(page).goto()
  await page.getByRole('button', { name: 'Favorite A New Hope' }).click()
  await page.getByRole('link', { name: 'Favorites (1)' }).click()
  await expect(page.getByRole('list', { name: 'Favorite films' })).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test('not-found page', async ({ page }) => {
  await page.goto('/wookiees/1')
  await expect(page.getByRole('heading', { level: 1, name: 'Not found' })).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test('API error state', async ({ page }) => {
  // Fail the films request (with the CORS header, so the app sees the 503 itself).
  await page.route('https://swapi.info/api/films', (route) =>
    route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' } }),
  )
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})
