// Visual check for the decorative episode numerals (film cards and the film
// page hero). Outlined numerals made "I", "II" and "III" look like hollow
// missing-glyph boxes, so the numerals must be filled and drawn in the
// serif face (whose I has serifs), with enough contrast to read as a graphic.
import { expect, test } from '@playwright/test'
import { mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

/** Computed style of the decorative numeral(s) on the page. */
const numeralStyles = (page, selector) =>
  page.locator(selector).evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el)
      return {
        text: el.textContent,
        font: s.fontFamily,
        fill: s.webkitTextFillColor || s.color,
        stroke: parseFloat(s.webkitTextStrokeWidth) || 0,
      }
    }),
  )

test('film card numerals are filled serif letters', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('list', { name: 'Films' }).waitFor()
  // The serif face must actually have loaded (not a fallback).
  // Fonts load asynchronously (font-display: swap), so wait for it rather than check once.
  await expect.poll(() => page.evaluate(() => document.fonts.check('700 48px Cinzel'))).toBe(true)
  const numerals = await numeralStyles(page, '[data-episode-numeral]')
  expect(numerals.map((n) => n.text)).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI'])
  for (const n of numerals) {
    expect(n.font).toContain('Cinzel')
    expect(n.stroke).toBe(0)
    expect(n.fill).not.toBe('rgba(0, 0, 0, 0)')
  }
})

test('the film page numeral is a filled serif letter too', async ({ page, viewport }) => {
  // The hero numeral is shown from the sm breakpoint (640 px) up.
  test.skip(viewport.width < 640, 'the hero numeral is hidden below 640 px')
  // Film 4 is Episode I, the case that looked like an empty box.
  await page.goto('/films/4')
  await page.getByRole('heading', { level: 1, name: 'The Phantom Menace' }).waitFor()
  const [numeral] = await numeralStyles(page, '[data-episode-numeral]')
  expect(numeral.text).toBe('I')
  expect(numeral.font).toContain('Cinzel')
  expect(numeral.stroke).toBe(0)
  expect(numeral.fill).not.toBe('rgba(0, 0, 0, 0)')
})
