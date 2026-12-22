// Page object for a film's detail view and its character sheet.
export class FilmDetailPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
    this.characterList = page.getByRole('list', { name: 'Characters' })
    this.sheet = page.getByRole('dialog')
  }

  async goto(id) {
    await this.page.goto(`/films/${id}`)
  }

  heading(title) {
    return this.page.getByRole('heading', { level: 1, name: title })
  }

  async openCharacter(name) {
    await this.characterList.getByRole('button', { name }).click()
    await this.sheet.waitFor()
  }

  tab(name) {
    return this.page.getByRole('tab', { name: new RegExp(`^${name} \\(`) })
  }
}
