// End-to-end error handling: a failing API with recovery, an unknown record,
// and one failed item in a list. The API is served from test/fixtures by
// Playwright's page.route (support/mockApi.js), against the production build.
import { expect, test } from '@playwright/test'
import { FilmDetailPage } from '../pages/FilmDetailPage'
import { leaveOutOfCollection, mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

test('a failing API shows an error, and Try again recovers', async ({ page }) => {
  // Registered after mockApi, so it takes precedence until removed.
  const fail = (route) =>
    route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' } })
  await page.route('https://swapi.info/api/films', fail)
  await page.goto('/')
  const alert = page.getByRole('alert')
  // Long timeout: a 500 is retryable, so the alert only appears after the query layer's retries.
  await expect(alert).toContainText('The films could not be loaded', { timeout: 20_000 })

  // Remove the failing route so mockApi answers again, then retry.
  await page.unroute('https://swapi.info/api/films', fail)
  await alert.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('list', { name: 'Films' }).getByRole('listitem')).toHaveCount(6)
})

test('an unknown film shows the not-found page', async ({ page }) => {
  await page.goto('/films/99')
  await expect(page.getByRole('heading', { level: 1, name: 'Not found' })).toBeVisible()
  await expect(page).toHaveTitle('Not found — Star Wars Explorer')
})

test('one failing character leaves the others listed, with a retry', async ({ page }) => {
  // C-3PO is missing from the people collection, so the app asks for him on his own; that fails.
  await leaveOutOfCollection(page, 'people', '2')
  await page.route('https://swapi.info/api/people/2', (route) =>
    route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }),
  )
  const film = new FilmDetailPage(page)
  await film.goto(1)
  await expect(film.characterList.getByRole('button', { name: 'Luke Skywalker' })).toBeVisible()
  await expect(film.characterList.getByText("Couldn't load this character.")).toBeVisible()
  await expect(
    film.characterList.getByRole('button', { name: 'Retry loading character' }),
  ).toBeVisible()
})
