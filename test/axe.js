// Accessibility assertions for Vitest, using axe-core (the engine behind most
// automated WCAG checks) inside jsdom. Test infrastructure, used by component
// and integration tests; the browser-side twin is e2e/support/axe.js.
// Usage: expect(await axeViolations(container)).toEqual([]) — an empty list
// means zero violations of any impact.
import axe from 'axe-core'

// axe-core allows one run at a time per document ("Axe is already running").
// A slow run left over from a timed-out test would make every later call
// fail, so calls are queued: each starts after the previous one settles.
/** @type {Promise<unknown>} */
let queue = Promise.resolve()

/**
 * Runs axe over part of the document (or all of it) and returns its violations.
 *
 * @param {Element | Document} [context] what to scan; defaults to the whole document
 * @param {{ page?: boolean }} [options] page: true also enables the whole-page
 *   rules (landmarks, a single h1, all content inside a region). Leave it off
 *   when scanning one component, which can't satisfy them on its own.
 * @returns {Promise<{ rule: string, impact: string, help: string, nodes: string[] }[]>}
 */
export function axeViolations(context = document, options = {}) {
  const run = queue.then(() => runAxe(context, options))
  queue = run.catch(() => {}) // a failed run must not block the queue
  return run
}

async function runAxe(context, { page = false }) {
  const results = await axe.run(context, {
    // WCAG 2.0 / 2.1 / 2.2 levels A and AA, plus axe's best-practice rules.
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
  // A compact summary, so a failing test shows what is wrong and where
  // (each node is a CSS selector path to the offending element).
  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }))
}
