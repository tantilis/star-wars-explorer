// Page object for a film's detail view and its character sheet. Wraps the
// locators and actions the specs need, so a markup change is fixed here once
// rather than in every spec. Locators find elements by role and accessible
// name, as a screen reader would, which also checks the markup is accessible.

/** The film detail page (/films/:id): heading, relation tabs, character list and sheet. */
export class FilmDetailPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
    this.characterList = page.getByRole('list', { name: 'Characters' })
    // The character sheet is a modal dialog; only one can be open at a time.
    this.sheet = page.getByRole('dialog')
  }

  /** @param {number | string} id the film id, e.g. 1 */
  async goto(id) {
    await this.page.goto(`/films/${id}`)
  }

  /** The page's h1 for a given film title. */
  heading(title) {
    return this.page.getByRole('heading', { level: 1, name: title })
  }

  /** Opens a character's sheet from the Characters list and waits for the dialog. */
  async openCharacter(name) {
    await this.characterList.getByRole('button', { name }).click()
    await this.sheet.waitFor()
  }

  /** A relation tab by label; tabs read "Characters (18)", so match the label and the opening bracket. */
  tab(name) {
    return this.page.getByRole('tab', { name: new RegExp(`^${name} \\(`) })
  }
}
