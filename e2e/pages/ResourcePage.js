// Page object for the generic person/planet/starship/vehicle/species page.
export class ResourcePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
  }

  async goto(kind, id) {
    await this.page.goto(`/${kind}/${id}`)
  }

  heading(name) {
    return this.page.getByRole('heading', { level: 1, name })
  }

  fact(label) {
    return this.page.locator('dt', { hasText: label }).locator('xpath=following-sibling::dd[1]')
  }
}
