// Size budget for the initial JavaScript: the entry script and the chunks
// index.html preloads, which every first visit downloads before the page can
// render. Run after `npm run build` (`npm run size`, and a CI step); it fails
// when they grow past the budget, gzip-compressed as a server would send them.
//
// There is no universal standard for this number. The budget is the size this
// script measured for the current build (181.0 KB gzip) plus 3 % headroom, so
// it works as a ratchet: the bundle can't quietly grow.
// Raise it on purpose, in review, if a change is worth the cost. The practice
// of setting such budgets: web.dev/articles/performance-budgets-101. README,
// "Performance targets".
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

/** The budget, in bytes of gzip (186.5 KB). */
export const BUDGET_BYTES = 186_500

/**
 * The initial scripts index.html loads: the module entry and modulepreload
 * links (lazily loaded page chunks are not listed there, so not counted).
 * @param {string} html the built index.html
 * @returns {string[]} paths relative to dist/, e.g. "assets/index-abc.js"
 */
export function initialScripts(html) {
  const sources = [
    ...html.matchAll(/<script[^>]*type="module"[^>]*src="\/([^"]+\.js)"/g),
    ...html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="\/([^"]+\.js)"/g),
  ]
  return sources.map((match) => match[1])
}

/**
 * Measure the initial scripts in `dist` against `budget`.
 * @param {string} dist the build output folder
 * @param {number} [budget] bytes of gzip
 * @returns {{ ok: boolean, bytes: number, message: string }}
 */
export function checkBundleSize(dist, budget = BUDGET_BYTES) {
  const html = readFileSync(path.join(dist, 'index.html'), 'utf8')
  const bytes = initialScripts(html)
    .map((file) => gzipSync(readFileSync(path.join(dist, file))).length)
    .reduce((sum, size) => sum + size, 0)
  const kb = (n) => (n / 1000).toFixed(1)
  const ok = bytes <= budget
  return {
    ok,
    bytes,
    message: ok
      ? `Initial JavaScript is ${kb(bytes)} KB gzip, within the budget of ${kb(budget)} KB.`
      : `Initial JavaScript is ${kb(bytes)} KB gzip, over the budget of ${kb(budget)} KB. ` +
        'Split the new code out (React.lazy) or raise BUDGET_BYTES in scripts/check-bundle-size.js on purpose.',
  }
}

// Run directly (npm run size): check dist/ and fail the step when over budget.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = checkBundleSize(fileURLToPath(new URL('../dist', import.meta.url)))
  console.log(result.message)
  if (!result.ok) process.exit(1)
}
