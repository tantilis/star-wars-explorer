// Accessibility assertions for Vitest, using axe-core (the engine behind most
// automated WCAG checks). Usage: expect(await axeViolations(container)).toEqual([])
// — an empty list means zero violations of any impact.
import axe from 'axe-core'

export interface AxeOptions {
  /**
   * Whole pages are checked against every rule. A component rendered on its own
   * isn't a page, so page-level rules (content inside landmarks, one h1) are off.
   */
  page?: boolean
}

export async function axeViolations(context: Element | Document = document, { page = false } = {}) {
  const results = await axe.run(context, {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    },
    rules: {
      // jsdom has no layout or colors; contrast is checked in the real browser (Playwright).
      'color-contrast': { enabled: false },
      region: { enabled: page },
      'page-has-heading-one': { enabled: page },
      'landmark-one-main': { enabled: page },
    },
  })
  // A compact summary, so a failing test shows what is wrong and where.
  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }))
}
