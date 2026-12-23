// Smoke tests against the real swapi.info: proves real-time access end to end.
// Not mocked: the production build calls the live API. Only the "live"
// Playwright project runs this file, and CI doesn't fail on it, because the
// service and the network are outside our control. Long timeouts for the same reason.
import { expect, test } from '@playwright/test'

test('the real API lists six films', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('list', { name: 'Films' }).getByRole('listitem')).toHaveCount(6, {
    timeout: 20_000,
  })
})

test('the real API serves Luke Skywalker', async ({ page }) => {
  await page.goto('/people/1')
  await expect(page.getByRole('heading', { level: 1, name: 'Luke Skywalker' })).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByRole('link', { name: 'Tatooine' })).toBeVisible({ timeout: 20_000 })
})

test('the real API lists all 18 characters of A New Hope from one collection request', async ({
  page,
}) => {
  const requested = []
  page.on('request', (request) => {
    if (request.url().startsWith('https://swapi.info/'))
      requested.push(new URL(request.url()).pathname)
  })
  await page.goto('/films/1')
  const characters = page.getByRole('list', { name: 'Characters' })
  // Every real record passed validation: 18 names, no inline errors.
  await expect(characters.getByRole('button')).toHaveCount(18, { timeout: 20_000 })
  await expect(characters.getByRole('button', { name: 'Luke Skywalker' })).toBeVisible()
  expect(requested).toEqual(['/api/films/1', '/api/people'])
})
