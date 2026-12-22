// Breakpoint matrix: the intended layout at 320, 390, 768, 1024 and 1440 px,
// measured from the real DOM (computed grid columns and element boxes), not
// from screenshots.
//
// Tailwind's prefixes are min-width media queries: sm = 640 px, md = 768 px,
// lg = 1024 px. jsdom (Vitest) has no layout engine, so this is the only place
// these rules are proven. The API is mocked with page.route (fixtures).
// Each width sets its own viewport, so this runs once, in the desktop project.
import { expect, test } from '@playwright/test'
import { FilmDetailPage } from '../pages/FilmDetailPage'
import { FilmsPage } from '../pages/FilmsPage'
import { mockApi } from '../support/mockApi'
import { columnCount, scrollsSideways, settled } from '../support/layout'

/**
 * What each width should look like. Columns are CSS grid tracks.
 * - filmColumns: films list (md:grid-cols-2)
 * - searchColumns: search form fields (sm:grid-cols-2, lg: one row of 4)
 * - factColumns: film facts (sm:grid-cols-2)
 * - relatedColumns: related records on a resource page (sm: 2, lg: 3)
 * - headerOneRow: brand and nav side by side (they wrap below ~440 px)
 * - numeral: the film page's big episode numeral (sm and up)
 * - sheetFullWidth: the character sheet covers the screen (below sm) or is a
 *   448 px side panel on the right (sm:max-w-md)
 */
const MATRIX = [
  {
    width: 320,
    filmColumns: 1,
    searchColumns: 1,
    factColumns: 1,
    relatedColumns: 1,
    headerOneRow: false,
    numeral: false,
    sheetFullWidth: true,
  },
  {
    width: 390,
    filmColumns: 1,
    searchColumns: 1,
    factColumns: 1,
    relatedColumns: 1,
    headerOneRow: false,
    numeral: false,
    sheetFullWidth: true,
  },
  {
    width: 768,
    filmColumns: 2,
    searchColumns: 2,
    factColumns: 2,
    relatedColumns: 2,
    headerOneRow: true,
    numeral: true,
    sheetFullWidth: false,
  },
  {
    width: 1024,
    filmColumns: 2,
    searchColumns: 4,
    factColumns: 2,
    relatedColumns: 3,
    headerOneRow: true,
    numeral: true,
    sheetFullWidth: false,
  },
  {
    width: 1440,
    filmColumns: 2,
    searchColumns: 4,
    factColumns: 2,
    relatedColumns: 3,
    headerOneRow: true,
    numeral: true,
    sheetFullWidth: false,
  },
]

/** Every page type, for the overflow check. */
const PAGES = [
  '/',
  '/?q=zzz',
  '/films/1',
  '/people/1',
  '/planets/1',
  '/starships/12',
  '/vehicles/14',
  '/species/2',
  '/favorites',
  '/no/such/page',
]

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'the matrix sets its own viewport sizes; runs in the desktop project')
  await mockApi(page)
})

for (const expected of MATRIX) {
  // One block per width; each test resizes to that width before loading.
  test.describe(`at ${expected.width} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: expected.width, height: 900 })
    })

    test('films list: grid columns, search form and header arrangement', async ({ page }) => {
      const films = new FilmsPage(page)
      await films.goto()
      await expect(films.filmCards).toHaveCount(6)
      expect(await columnCount(page.getByRole('list', { name: 'Films' }))).toBe(
        expected.filmColumns,
      )
      expect(await columnCount(films.fromYear)).toBe(expected.searchColumns)

      // Header: brand and nav share a row when the nav starts above the brand's bottom edge.
      const brand = await page.getByRole('link', { name: 'Star Wars Explorer' }).boundingBox()
      const nav = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
      expect(nav.y < brand.y + brand.height).toBe(expected.headerOneRow)
    })

    test('film page: facts, numeral, tabs and character sheet', async ({ page }) => {
      const film = new FilmDetailPage(page)
      await film.goto(1)
      await expect(film.heading('A New Hope')).toBeVisible()

      expect(await columnCount(page.locator('dl').first())).toBe(expected.factColumns)
      await expect(page.locator('[data-episode-numeral]')).toBeVisible({
        visible: expected.numeral,
      })

      // Tabs are usable: every tab fully on screen (they wrap, never clip) and
      // the tab list ends above the panel (no overlap).
      const tabs = page.getByRole('tab')
      await expect(tabs).toHaveCount(5)
      for (const tab of await tabs.all()) {
        const box = await tab.boundingBox()
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(expected.width)
      }
      const list = await page.getByRole('tablist').boundingBox()
      const panel = await page.getByRole('tabpanel').boundingBox()
      expect(list.y + list.height).toBeLessThanOrEqual(panel.y)

      // Sheet: full screen width on phones, a 448 px panel on the right otherwise.
      await film.openCharacter('Luke Skywalker')
      await expect(film.sheet).toContainText('172 cm')
      await settled(film.sheet)
      const sheet = await film.sheet.boundingBox()
      expect(Math.round(sheet.x + sheet.width)).toBe(expected.width)
      expect(Math.round(sheet.width)).toBe(expected.sheetFullWidth ? expected.width : 448)
    })

    test('resource page: related records grid', async ({ page }) => {
      await page.goto('/people/1')
      const filmsList = page.getByRole('list', { name: 'Films' })
      await expect(filmsList.getByRole('link')).toHaveCount(4)
      expect(await columnCount(filmsList)).toBe(expected.relatedColumns)
    })

    test('no page scrolls sideways', async ({ page }) => {
      for (const path of PAGES) {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        expect(await scrollsSideways(page), path).toBe(false)
      }
    })
  })
}
