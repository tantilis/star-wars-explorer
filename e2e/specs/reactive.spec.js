// Live UI updates with no page reload: each user action updates every part of
// the screen that depends on it, at once. Runs on desktop, tablet and phone.
// The API is mocked with page.route. "No reload" is proven with a marker on
// window, which a reload would wipe. The same behaviors are also covered in
// jsdom by test/integration/reactive.test.jsx.
import { expect, test } from '@playwright/test'
import { FilmDetailPage } from '../pages/FilmDetailPage'
import { FilmsPage } from '../pages/FilmsPage'
import { mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

/** Mark the loaded page; expectNoReload fails if the page was reloaded since. */
const markPage = (page) => page.evaluate(() => (window.__sameDocument = true))
const expectNoReload = async (page) =>
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true)

/** The header's polite live region that announces the favorites count. */
const favoritesAnnouncement = (page) => page.locator('header [aria-live="polite"]')

test('starring a film updates the header count and announces it', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await markPage(page)
  await expect(page.getByRole('link', { name: 'Favorites (0)' })).toBeVisible()

  await films.favoriteButton('A New Hope').click()
  await expect(films.favoriteButton('A New Hope')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'Favorites (1)' })).toBeVisible()
  await expect(favoritesAnnouncement(page)).toHaveText('1 favorite')
  await expectNoReload(page)
})

test('unstarring on the favorites page removes the item and updates the count', async ({
  page,
}) => {
  const films = new FilmsPage(page)
  await films.goto()
  await films.favoriteButton('A New Hope').click()
  await films.favoriteButton('The Empire Strikes Back').click()
  await page.getByRole('link', { name: 'Favorites (2)' }).click()
  await markPage(page)

  const list = page.getByRole('list', { name: 'Favorite films' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await page.getByRole('button', { name: 'Favorite A New Hope' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list.getByRole('link', { name: 'A New Hope' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Favorites (1)' })).toBeVisible()
  await expect(favoritesAnnouncement(page)).toHaveText('1 favorite')
  await expectNoReload(page)
})

test('a search updates the result count, the list and the URL together', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await markPage(page)
  await expect(page.getByRole('status')).toHaveText('6 films')

  await films.search('of the')
  await expect(page.getByRole('status')).toHaveText('3 films match')
  await expect(films.filmCards).toHaveCount(3)
  await expect(page).toHaveURL(/\?q=of\+the$/)
  await expectNoReload(page)
})

test('Back and Forward restore the previous filters and results', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await markPage(page)
  await films.search('of the')
  await expect(films.filmCards).toHaveCount(3)
  await films.search('empire')
  await expect(films.filmCards).toHaveCount(1)

  await page.goBack()
  await expect(films.filmCards).toHaveCount(3)
  await expect(films.searchBox).toHaveValue('of the')
  await page.goForward()
  await expect(films.filmCards).toHaveCount(1)
  await expect(films.searchBox).toHaveValue('empire')
  await expectNoReload(page)
})

test('switching tabs shows that relation, with as many items as its tab says', async ({ page }) => {
  const film = new FilmDetailPage(page)
  await film.goto(1)
  await markPage(page)

  for (const name of ['Characters', 'Planets', 'Starships']) {
    const tab = film.tab(name)
    await tab.click()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    // The tab label carries the count, e.g. "Planets (3)".
    const count = Number((await tab.textContent()).match(/\((\d+)\)/)[1])
    const panel = page.getByRole('tabpanel')
    await expect(panel.getByRole('list', { name })).toBeVisible()
    await expect(panel.getByRole('listitem')).toHaveCount(count)
  }
  await expectNoReload(page)
})

test('Try again replaces the error with the data in place', async ({ page }) => {
  // Registered after mockApi, so it wins until removed.
  const fail = (route) =>
    route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' } })
  await page.route('https://swapi.info/api/films', fail)
  await page.goto('/')
  const alert = page.getByRole('alert')
  await expect(alert).toContainText('The films could not be loaded', { timeout: 20_000 })
  await markPage(page)

  await page.unroute('https://swapi.info/api/films', fail)
  await alert.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('list', { name: 'Films' }).getByRole('listitem')).toHaveCount(6)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expectNoReload(page)
})

test('the crawl button pauses and plays, and says which it will do next', async ({ page }) => {
  await new FilmDetailPage(page).goto(1)
  await markPage(page)
  const crawl = page.locator('.crawl-text')
  const playState = () => crawl.evaluate((el) => getComputedStyle(el).animationPlayState)

  await page.getByRole('button', { name: 'Pause crawl' }).click()
  await expect(page.getByRole('button', { name: 'Play crawl' })).toBeVisible()
  expect(await playState()).toBe('paused')

  await page.getByRole('button', { name: 'Play crawl' }).click()
  await expect(page.getByRole('button', { name: 'Pause crawl' })).toBeVisible()
  expect(await playState()).toBe('running')
  await expectNoReload(page)
})

test('going offline explains the wait, and the page loads once back online', async ({
  page,
  context,
}) => {
  await new FilmsPage(page).goto()
  await markPage(page)

  // The browser fires "offline"; queries for anything not yet cached pause.
  await context.setOffline(true)
  const offline = page.getByText(/You're offline/)
  await expect(offline).toBeVisible()
  // The film itself comes from the list already loaded; its characters can't load yet.
  await page.getByRole('link', { name: 'A New Hope' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'A New Hope' })).toBeVisible()
  const characters = page.getByRole('list', { name: 'Characters' })
  await expect(characters.getByText('Loading character…').first()).toBeAttached()
  await expect(characters.getByRole('button', { name: 'Luke Skywalker' })).toHaveCount(0)

  // Back online: the paused requests resume by themselves and the message goes.
  await context.setOffline(false)
  await expect(characters.getByRole('button', { name: 'Luke Skywalker' })).toBeVisible()
  await expect(offline).toHaveCount(0)
  await expectNoReload(page)
})
