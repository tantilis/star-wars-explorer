// Accessibility scan with axe-core in the real browser (colors, layout and
// focus are real here, unlike jsdom). Tags cover Section 508 and WCAG 2.2 AA.
import AxeBuilder from '@axe-core/playwright'

export const A11Y_TAGS = ['section508', 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * Violations on the current page, summarised (empty = pass).
 * @param {import('@playwright/test').Page} page
 */
export async function axeViolations(page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze()
  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }))
}
