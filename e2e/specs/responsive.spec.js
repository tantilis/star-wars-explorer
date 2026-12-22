// Responsive layout and visual accessibility: reflow at 320 px (WCAG 1.4.10),
// 200 % zoom (1.4.4), text spacing (1.4.12), reduced motion (2.3.3) and target
// size (2.5.8). The API is served from test/fixtures by Playwright's page.route
// (support/mockApi.js), against the production build.
import { expect, test } from '@playwright/test'
import { mockApi } from '../support/mockApi'

// Skipped on the mobile project: these tests set their own viewport sizes.
test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'these set their own viewport')
  await mockApi(page)
})

const pages = ['/', '/films/1', '/people/1', '/favorites']

/** True if the page scrolls sideways. */
const scrollsSideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

for (const path of pages) {
  test(`reflows at 320 px without horizontal scrolling: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(await scrollsSideways(page)).toBe(false)
  })
}

test('works at 200 % zoom', async ({ page }) => {
  // 200 % zoom of a 1280 px window leaves 640 CSS px.
  await page.setViewportSize({ width: 640, height: 400 })
  await page.goto('/films/1')
  await page.waitForLoadState('networkidle')
  expect(await scrollsSideways(page)).toBe(false)
  await expect(page.getByRole('heading', { level: 1, name: 'A New Hope' })).toBeVisible()
})

test('keeps working with increased text spacing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/')
  // The WCAG 1.4.12 text-spacing values, forced over the app's own styles.
  await page.addStyleTag({
    content:
      '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
  })
  expect(await scrollsSideways(page)).toBe(false)
  await expect(page.getByRole('list', { name: 'Films' }).getByRole('listitem')).toHaveCount(6)
})

test('with reduced motion the crawl is static text', async ({ page }) => {
  // Like turning on the OS "reduce motion" setting.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/films/1')
  await expect(page.getByText(/It is a period of civil war/)).toBeVisible()
  await expect(page.locator('.crawl-text')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /crawl/ })).toHaveCount(0)
})

test('the crawl can be paused', async ({ page }) => {
  await page.goto('/films/1')
  await page.getByRole('button', { name: 'Pause crawl' }).click()
  const state = await page
    .locator('.crawl-text')
    .evaluate((el) => getComputedStyle(el).animationPlayState)
  expect(state).toBe('paused')
})

test('buttons and controls are at least 24 × 24 px', async ({ page }) => {
  await page.goto('/films/1')
  await page.waitForLoadState('networkidle')
  // Measure every interactive control in the page; width 0 means hidden, so skip those.
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, input, select, [role="tab"], nav a')]
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && (box.width < 24 || box.height < 24))
      .map(({ el }) => el.outerHTML.slice(0, 80)),
  )
  expect(small).toEqual([])
})
