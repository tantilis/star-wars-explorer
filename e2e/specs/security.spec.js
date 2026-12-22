// The production build carries a Content-Security-Policy; the app must run
// under it with no violations.
import { expect, test } from '@playwright/test'
import { mockApi } from '../support/mockApi'

test('the app runs under its Content-Security-Policy with no violations', async ({ page }) => {
  await mockApi(page)
  await page.addInitScript(() => {
    window.__cspViolations = []
    document.addEventListener('securitypolicyviolation', (e) =>
      window.__cspViolations.push(`${e.violatedDirective} ${e.blockedURI}`),
    )
  })
  await page.goto('/')
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content')
  expect(csp).toContain("script-src 'self'")
  expect(csp).toContain("object-src 'none'")

  await page.getByRole('link', { name: 'A New Hope' }).click()
  await page.getByRole('button', { name: 'Luke Skywalker' }).click()
  await page.getByRole('link', { name: 'View full profile' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Luke Skywalker' })).toBeVisible()
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([])
})

test('requests to the API carry no credentials or referrer', async ({ page }) => {
  await mockApi(page)
  const request = page.waitForRequest('https://swapi.info/api/films')
  await page.goto('/')
  const headers = (await request).headers()
  expect(headers.cookie).toBeUndefined()
  expect(headers.referer).toBeUndefined()
})
