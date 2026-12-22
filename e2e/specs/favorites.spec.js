import { expect, test } from '@playwright/test'
import { FilmsPage } from '../pages/FilmsPage'
import { mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

test('a favorite survives a page reload', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await films.favoriteButton('A New Hope').click()
  await expect(films.favoriteButton('A New Hope')).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await expect(films.favoriteButton('A New Hope')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'Favorites (1)' }).click()
  await expect(page.getByRole('list', { name: 'Favorite films' })).toContainText('A New Hope')
})

test('the character sheet works on a touch screen', async ({ page }) => {
  await page.goto('/films/1')
  await page.getByRole('button', { name: 'Luke Skywalker' }).click()
  await expect(page.getByRole('dialog', { name: 'Luke Skywalker' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
})
