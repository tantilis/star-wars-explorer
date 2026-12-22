// Page object for the films list (master view).
export class FilmsPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
    this.heading = page.getByRole('heading', { level: 1, name: 'The films' })
    this.filmCards = page.getByRole('list', { name: 'Films' }).getByRole('listitem')
    this.searchBox = page.getByLabel('Title, director or producer')
    this.fromYear = page.getByLabel('Released from')
    this.toYear = page.getByLabel('Released to')
    this.searchButton = page.getByRole('button', { name: 'Search' })
  }

  async goto(query = '') {
    await this.page.goto(`/${query}`)
    await this.heading.waitFor()
  }

  async search(text) {
    await this.searchBox.fill(text)
    await this.searchButton.click()
  }

  async openFilm(title) {
    await this.page.getByRole('link', { name: title }).click()
  }

  favoriteButton(title) {
    return this.page.getByRole('button', {
      name: new RegExp(`(Add|Remove) ${title} (to|from) favorites`),
    })
  }
}
