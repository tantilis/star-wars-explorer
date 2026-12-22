// Smoke tests against the real swapi.info: proves real-time access end to end.
// Not mocked, so they depend on the network (non-blocking in CI).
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
