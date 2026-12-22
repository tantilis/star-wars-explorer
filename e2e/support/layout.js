// Layout measurements in the real browser, shared by the responsive specs.
// (jsdom has no layout engine, so these can only be measured here.)

/**
 * Number of grid columns of the nearest CSS grid at or above an element:
 * the computed grid-template-columns lists one track size per column
 * ("352px 352px" = 2).
 * @param {import('@playwright/test').Locator} locator
 * @returns {Promise<number>}
 */
export function columnCount(locator) {
  return locator.evaluate((el) => {
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.display === 'grid') return style.gridTemplateColumns.split(' ').length
    }
    throw new Error('no CSS grid above this element')
  })
}

/**
 * True if the page is wider than the viewport (WCAG 1.4.10 reflow failure).
 * @param {import('@playwright/test').Page} page
 */
export function scrollsSideways(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
}

/**
 * Wait until an element's CSS animations and transitions have finished (e.g.
 * the sheet's slide-in), so its box is measured at rest, not mid-animation.
 * @param {import('@playwright/test').Locator} locator
 */
export function settled(locator) {
  return locator.evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        // Endless animations (e.g. a loading placeholder's pulse) never finish.
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        // A cancelled animation rejects `finished` (AbortError, seen on WebKit);
        // it has stopped all the same.
        .map((a) => a.finished.catch(() => {})),
    ),
  )
}
