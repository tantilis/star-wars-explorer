// End-to-end security: the production build carries a Content-Security-Policy
// (injected by vite.config.js) and the app must run under it with no
// violations; API requests carry no cookies or Referer. The API is served from
// test/fixtures by Playwright's page.route (support/mockApi.js), against the
// production build.
import { expect, test } from '@playwright/test'
import { mockApi } from '../support/mockApi'

test('the app runs under its Content-Security-Policy with no violations', async ({ page }) => {
  await mockApi(page)
  // Runs before any page script: collect every CSP violation the browser reports.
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

  // Walk through a few pages so fonts, styles, the dialog and API calls all load under the policy.
  await page.getByRole('link', { name: 'A New Hope' }).click()
  await page.getByRole('button', { name: 'Luke Skywalker' }).click()
  await page.getByRole('link', { name: 'View full profile' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Luke Skywalker' })).toBeVisible()
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([])
})

test('requests to the API carry no credentials or referrer', async ({ page }) => {
  await mockApi(page)
  // Start waiting before navigating, so the request can't be missed.
  const request = page.waitForRequest('https://swapi.info/api/films')
  await page.goto('/')
  const headers = (await request).headers()
  expect(headers.cookie).toBeUndefined()
  expect(headers.referer).toBeUndefined()
})

test('the production build writes nothing to the console', async ({ page }) => {
  // Telemetry logs to the console only on the dev server; a production build
  // without a connection string is silent. Any other console output (warnings,
  // errors) on a normal journey would also be a defect.
  await mockApi(page)
  const messages = []
  page.on('console', (message) => {
    // WebKit itself reports the <link rel="preconnect"> in index.html; not the app's output.
    if (message.text().startsWith('Successfully preconnected')) return
    messages.push(`${message.type()}: ${message.text()}`)
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'A New Hope' }).click()
  await page.getByRole('button', { name: 'Luke Skywalker' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(messages).toEqual([])
})
