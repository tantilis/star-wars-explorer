// Keyboard-only use: everything reachable with Tab / Enter / Escape, with a
// visible focus indicator, and focus managed on navigation and in the sheet.
// The API is served from test/fixtures by Playwright's page.route
// (support/mockApi.js), against the production build.
import { expect, test } from '@playwright/test'
import { leaveOutOfCollection, mockApi } from '../support/mockApi'

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard journey runs on desktop')
  await mockApi(page)
})

/**
 * Press Tab until the given locator's element is focused; fails after `max`
 * presses, which means the element is not reachable by keyboard.
 */
async function tabTo(page, locator, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab')
    if (await locator.evaluate((el) => el === document.activeElement)) return
  }
  throw new Error('never reached by Tab')
}

test('list → film → character sheet → full profile using only the keyboard', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('list', { name: 'Films' }).waitFor()

  // The skip link is the first stop and jumps to the main content.
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()

  await tabTo(page, page.getByRole('link', { name: 'A New Hope' }))
  await page.keyboard.press('Enter')
  const heading = page.getByRole('heading', { level: 1, name: 'A New Hope' })
  await expect(heading).toBeFocused() // focus moves to the new page's heading

  const luke = page.getByRole('button', { name: 'Luke Skywalker' })
  await tabTo(page, luke)
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog', { name: 'Luke Skywalker' })
  await expect(sheet).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(luke).toBeFocused() // focus returns to the button that opened it

  await page.keyboard.press('Enter')
  await tabTo(page, sheet.getByRole('link', { name: 'View full profile' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Luke Skywalker' })).toBeFocused()
})

// Checks the computed outline of the first 12 Tab stops (WCAG 2.4.7 focus visible).
test('focus is always visible', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('list', { name: 'Films' }).waitFor()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement)
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
    })
    expect(outline.style).not.toBe('none')
    expect(outline.width).toBeGreaterThanOrEqual(2)
  }
})

test('an invalid year is reported and focused, by keyboard only', async ({ page }) => {
  await page.goto('/')
  await tabTo(page, page.getByLabel('Released from'))
  await page.keyboard.type('1900')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('Enter a year from 1977')
  await expect(page.getByLabel('Released from')).toBeFocused()
  await expect(page.getByLabel('Released from')).toHaveAttribute('aria-invalid', 'true')
})

test('an error-summary link moves focus to its field', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Released from').fill('1900')
  await page.getByRole('button', { name: 'Search' }).click()
  await page
    .getByRole('alert')
    .getByRole('link', { name: /Enter a year/ })
    .click()
  // The link changes the URL hash; nothing may then pull focus away (e.g. to the h1).
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('film-search-from')
})

/**
 * Fail the first three requests to `url` with a 500 (the request and the app's
 * two automatic retries), so the error with its Retry button shows; later
 * requests go on to the fixtures.
 */
async function failUntilRetried(page, url) {
  let failures = 0
  await page.route(url, (route) => {
    if (failures === 3) return route.fallback()
    failures += 1
    return route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' } })
  })
}

test('Try again keeps focus on the page: it lands on the heading', async ({ page }) => {
  await failUntilRetried(page, 'https://swapi.info/api/films')
  await page.goto('/')
  const tryAgain = page.getByRole('alert').getByRole('button', { name: 'Try again' })
  await tryAgain.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('list', { name: 'Films' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'The films' })).toBeFocused()
})

test('Retry on one character moves focus to that character once loaded', async ({ page }) => {
  // C-3PO is missing from the people collection, so the app asks for him on his own.
  await leaveOutOfCollection(page, 'people', '2')
  await failUntilRetried(page, 'https://swapi.info/api/people/2')
  await page.goto('/films/1')
  const retry = page.getByRole('button', { name: 'Retry loading character' })
  await retry.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'C-3PO' })).toBeFocused()
})
