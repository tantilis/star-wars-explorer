// Page object for the generic person/planet/starship/vehicle/species page,
// which renders every non-film kind from the resource registry.

/** A resource detail page (/:kind/:id). */
export class ResourcePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
  }

  /**
   * @param {string} kind e.g. "people"
   * @param {number | string} id
   */
  async goto(kind, id) {
    await this.page.goto(`/${kind}/${id}`)
  }

  /** The page's h1 for a record's name. */
  heading(name) {
    return this.page.getByRole('heading', { level: 1, name })
  }

  /** The value of a fact: facts are a <dl>, so take the <dd> right after the <dt> with this label. */
  fact(label) {
    return this.page.locator('dt', { hasText: label }).locator('xpath=following-sibling::dd[1]')
  }
}
