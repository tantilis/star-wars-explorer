// End-to-end favorites: persistence in the browser's real localStorage across a
// reload, and the character sheet on both projects, including the mobile one.
// The API is served from test/fixtures by Playwright's page.route
// (support/mockApi.js), against the production build.
import { expect, test } from '@playwright/test'
import { FilmsPage } from '../pages/FilmsPage'
import { mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

test('a favorite survives a page reload', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await films.favoriteButton('A New Hope').click()
  await expect(films.favoriteButton('A New Hope')).toHaveAttribute('aria-pressed', 'true')

  // A real reload: the app starts again and reads favorites back from localStorage.
  await page.reload()
  await expect(films.favoriteButton('A New Hope')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'Favorites (1)' }).click()
  await expect(page.getByRole('list', { name: 'Favorite films' })).toContainText('A New Hope')
})

// Runs in both projects; mocked-mobile emulates a Pixel 7 (small touch-enabled viewport).
test('the character sheet works on a touch screen', async ({ page }) => {
  await page.goto('/films/1')
  await page.getByRole('button', { name: 'Luke Skywalker' }).click()
  await expect(page.getByRole('dialog', { name: 'Luke Skywalker' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
})
