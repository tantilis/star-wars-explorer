// Page object for the films list (master view): the film cards and the search
// form. Locators use roles and labels, as a screen reader would find them.

/** The films list page (/). */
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

  /** @param {string} [query] a search string, e.g. "?q=hope" */
  async goto(query = '') {
    await this.page.goto(`/${query}`)
    await this.heading.waitFor()
  }

  /** Types into the search box and submits the form. */
  async search(text) {
    await this.searchBox.fill(text)
    await this.searchButton.click()
  }

  /** Follows a film card's title link. */
  async openFilm(title) {
    await this.page.getByRole('link', { name: title }).click()
  }

  /** A card's star toggle; its accessible name is "Favorite <title>" and aria-pressed shows the state. */
  favoriteButton(title) {
    return this.page.getByRole('button', {
      name: `Favorite ${title}`,
    })
  }
}
