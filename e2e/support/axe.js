// Accessibility scan with axe-core in the real browser (colors, layout and
// focus are real here, unlike jsdom). Tags cover Section 508 and WCAG 2.2 AA.
// E2E support, used by accessibility.spec.js; the jsdom twin is test/axe.js.
import AxeBuilder from '@axe-core/playwright'

/** The axe rule tags to run: Section 508, and WCAG 2.0 / 2.1 / 2.2 at levels A and AA. */
export const A11Y_TAGS = ['section508', 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * Violations on the current page, summarised (empty = pass). All rules for
 * the tags run, including color contrast, which jsdom can't check.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<{ rule: string, impact: string, nodes: string[] }[]>}
 */
export async function axeViolations(page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze()
  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }))
}
