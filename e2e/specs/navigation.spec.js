// End-to-end navigation: the master/detail journey across pages, search kept in
// the URL (so Back undoes it), deep links and relation tabs. The API is served
// from test/fixtures by Playwright's page.route (support/mockApi.js), against
// the production build.
import { expect, test } from '@playwright/test'
import { FilmDetailPage } from '../pages/FilmDetailPage'
import { FilmsPage } from '../pages/FilmsPage'
import { ResourcePage } from '../pages/ResourcePage'
import { mockApi } from '../support/mockApi'

test.beforeEach(async ({ page }) => mockApi(page))

test('list → film → character bio → full profile → homeworld', async ({ page }) => {
  const films = new FilmsPage(page)
  const film = new FilmDetailPage(page)
  const resource = new ResourcePage(page)

  await films.goto()
  await expect(films.filmCards).toHaveCount(6)
  await films.openFilm('A New Hope')

  await expect(film.heading('A New Hope')).toBeVisible()
  await expect(page).toHaveTitle('A New Hope — Star Wars Explorer')
  await film.openCharacter('Luke Skywalker')
  await expect(film.sheet).toContainText('172 cm')

  await film.sheet.getByRole('link', { name: 'View full profile' }).click()
  await expect(resource.heading('Luke Skywalker')).toBeVisible()
  await page.getByRole('link', { name: 'Tatooine' }).click()
  await expect(resource.heading('Tatooine')).toBeVisible()
  await expect(resource.fact('Population')).toHaveText('200,000')
})

test('search filters the list and is kept in the URL', async ({ page }) => {
  const films = new FilmsPage(page)
  await films.goto()
  await films.search('empire')
  await expect(films.filmCards).toHaveCount(1)
  // The search lives in the URL, so it can be shared and the browser's Back undoes it.
  await expect(page).toHaveURL(/\?q=empire$/)

  await page.goBack()
  await expect(films.filmCards).toHaveCount(6)
})

test('a deep link opens the film directly', async ({ page }) => {
  const film = new FilmDetailPage(page)
  await film.goto(2)
  await expect(film.heading('The Empire Strikes Back')).toBeVisible()
  await expect(film.tab('Characters')).toHaveAttribute('aria-selected', 'true')
})

test('other relations open from the tabs', async ({ page }) => {
  const film = new FilmDetailPage(page)
  await film.goto(1)
  await film.tab('Starships').click()
  await page.getByRole('link', { name: 'X-wing' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'X-wing' })).toBeVisible()
})

test('Back from a record opened in a tab returns to that tab', async ({ page }) => {
  const film = new FilmDetailPage(page)
  await film.goto(1)
  await film.tab('Planets').click()
  await expect(page).toHaveURL(/\/films\/1\?tab=planets$/)
  await page.getByRole('link', { name: 'Tatooine' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tatooine' })).toBeVisible()

  await page.goBack()
  await expect(film.tab('Planets')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('link', { name: 'Tatooine' })).toBeVisible()
})
