// Page-load behavior measured by Lighthouse. Web fonts must not move the page
// (Cumulative Layout Shift, a Core Web Vital), and the API connection is
// opened early so a deep link's data arrives sooner (Largest Contentful Paint).
//
// Fonts: The heading and body faces are preloaded from index.html so they
// arrive with the CSS, and use font-display: optional, so a font that is still
// missing when text first renders is skipped for that page view instead of
// swapped in later (which reflowed the page: CLS 0.26 to 0.33 in Lighthouse).
import { expect, test } from '@playwright/test'
import { mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

test('the heading and body fonts are preloaded', async ({ page }) => {
  await page.goto('/')
  const preloads = await page
    .locator('link[rel="preload"][as="font"]')
    .evaluateAll((links) => links.map((l) => ({ href: l.href, crossOrigin: l.crossOrigin })))
  const names = preloads.map(({ href }) =>
    href
      .split('/')
      .pop()
      .replace(/-[\w-]{8}\.woff2$/, ''),
  )
  expect(names.sort()).toEqual([
    'archivo-latin-wdth-normal',
    'news-cycle-latin-400-normal',
    'news-cycle-latin-700-normal',
  ])
  // Fonts are always fetched in CORS mode; without crossorigin the preload is wasted.
  for (const { crossOrigin } of preloads) expect(crossOrigin).toBe('anonymous')
})

test('late fonts do not shift the layout', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the Layout Instability API is Chromium-only')
  // Lighthouse's phone viewport: at this width the late fonts rewrapped the
  // headings and pushed the page down (desktop barely moved).
  await page.setViewportSize({ width: 412, height: 823 })
  // Hold every font back, as on a slow connection.
  await page.route('**/*.woff2', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500))
    await route.fallback()
  })
  await page.goto('/')
  await expect(page.getByRole('list', { name: 'Films' })).toBeVisible()
  await page.waitForTimeout(2_500) // the fonts have arrived by now

  // Sum of every layout shift not caused by user input: the page's CLS.
  const cls = await page.evaluate(
    () =>
      new Promise((resolve) => {
        new PerformanceObserver((list) => {
          resolve(
            list
              .getEntries()
              .filter((entry) => !entry.hadRecentInput)
              .reduce((sum, entry) => sum + entry.value, 0),
          )
        }).observe({ type: 'layout-shift', buffered: true })
        setTimeout(() => resolve(0), 500) // no entries at all: no shift
      }),
  )
  expect(cls).toBeLessThan(0.01)
})

test('the connection to the Star Wars API is opened before the app asks for data', async ({
  page,
}) => {
  await page.goto('/')
  // crossorigin: the app's fetches are CORS requests, which need their own connection.
  const preconnect = page.locator('link[rel="preconnect"][href="https://swapi.info"]')
  await expect(preconnect).toHaveAttribute('crossorigin', '')
})
