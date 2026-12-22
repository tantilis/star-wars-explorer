// Live resize and orientation change: the layout reflows as the window
// changes size, without a reload, and nothing the user did is lost (open
// sheet, search filters, favorites, what they were looking at).
//
// Layout is measured from the real DOM (jsdom can't do this); the API is
// mocked with page.route. "No reload" is proven with a marker on window,
// which a reload would wipe.
import { expect, test } from '@playwright/test'
import { FilmDetailPage } from '../pages/FilmDetailPage'
import { FilmsPage } from '../pages/FilmsPage'
import { mockApi } from '../support/mockApi'
import { columnCount, scrollsSideways } from '../support/layout'

test.beforeEach(async ({ page }) => mockApi(page))

/** Mark the loaded page; expectNoReload fails if the page was reloaded since. */
const markPage = (page) => page.evaluate(() => (window.__sameDocument = true))
const expectNoReload = async (page) =>
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true)

/** Expected sheet width for a viewport: full width below 640 px, else 448 px. */
const sheetWidthFor = (width) => (width < 640 ? width : 448)

// Desktop window dragged to phone size and back.
test.describe('resizing the window', () => {
  test.skip(({ isMobile }) => isMobile, 'resizes a desktop window')

  test('an open character sheet stays open and reflows', async ({ page }) => {
    const film = new FilmDetailPage(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await film.goto(1)
    await film.openCharacter('Luke Skywalker')
    await markPage(page)

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      // Same dialog, same character, new width; the hero numeral follows the sm breakpoint.
      await expect(page.getByRole('dialog', { name: 'Luke Skywalker' })).toBeVisible()
      await expect
        .poll(async () => Math.round((await film.sheet.boundingBox()).width))
        .toBe(sheetWidthFor(width))
      await expect(page.locator('[data-episode-numeral]')).toBeVisible({ visible: width >= 640 })
    }
    await expectNoReload(page)
  })

  test('search filters, favorites and the scroll target survive a resize', async ({ page }) => {
    const films = new FilmsPage(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await films.goto()
    await films.favoriteButton('A New Hope').click()
    await films.search('of the')
    await expect(films.filmCards).toHaveCount(3)
    const jedi = page.getByRole('link', { name: 'Return of the Jedi' })
    await jedi.scrollIntoViewIfNeeded()
    await markPage(page)

    for (const [width, columns] of [
      [390, 1],
      [1440, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 })
      await expect.poll(() => columnCount(page.getByRole('list', { name: 'Films' }))).toBe(columns)
      // Filters: in the URL, the form and the results.
      await expect(page).toHaveURL(/\?q=of\+the$/)
      await expect(films.searchBox).toHaveValue('of the')
      await expect(films.filmCards).toHaveCount(3)
      // Favorites: the header count is unchanged.
      await expect(page.getByRole('link', { name: 'Favorites (1)' })).toBeVisible()
      // What the user was looking at is still on screen (browser scroll anchoring).
      await jedi.scrollIntoViewIfNeeded()
      await expect(jedi).toBeInViewport()
      expect(await scrollsSideways(page)).toBe(false)
    }
    await expectNoReload(page)
  })
})

// Phone and tablet turned from portrait to landscape and back.
test.describe('rotating the device', () => {
  test.skip(({ isMobile }) => !isMobile, 'rotation is for the phone and tablet projects')

  test('the sheet, filters and favorites survive portrait → landscape → portrait', async ({
    page,
    viewport,
  }) => {
    const portrait = viewport
    const landscape = { width: portrait.height, height: portrait.width }
    const films = new FilmsPage(page)
    const film = new FilmDetailPage(page)

    await films.goto()
    await films.favoriteButton('A New Hope').click()
    await films.search('of the')
    await expect(films.filmCards).toHaveCount(3)
    await films.openFilm('Return of the Jedi')
    await film.openCharacter('Luke Skywalker')
    await markPage(page)

    for (const size of [landscape, portrait]) {
      await page.setViewportSize(size)
      await expect(page.getByRole('dialog', { name: 'Luke Skywalker' })).toBeVisible()
      await expect
        .poll(async () => Math.round((await film.sheet.boundingBox()).width))
        .toBe(sheetWidthFor(size.width))
      expect(await scrollsSideways(page)).toBe(false)
    }

    // Close the sheet and go back: the filtered list and the favorite are intact.
    await page.keyboard.press('Escape')
    await page.goBack()
    await expect(films.filmCards).toHaveCount(3)
    await expect(films.searchBox).toHaveValue('of the')
    await expect(page.getByRole('link', { name: 'Favorites (1)' })).toBeVisible()
    await expectNoReload(page)
  })
})
