// Unit tests for scripts/check-bundle-size.js, the CI check that the initial
// JavaScript (what every first visit downloads) stays within its gzip budget.
// Each test builds a throwaway dist folder.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterEach, describe, expect, it } from 'vitest'
import { BUDGET_BYTES, checkBundleSize, initialScripts } from '../scripts/check-bundle-size.js'

let dist
afterEach(() => dist && rmSync(dist, { recursive: true, force: true }))

/** A dist folder with index.html and the given files under assets/. */
function makeDist(html, files) {
  dist = mkdtempSync(path.join(tmpdir(), 'bundle-size-'))
  mkdirSync(path.join(dist, 'assets'))
  writeFileSync(path.join(dist, 'index.html'), html)
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(path.join(dist, 'assets', name), content)
  }
  return dist
}

const html = `<!doctype html><head>
  <script type="module" crossorigin src="/assets/index-abc.js"></script>
  <link rel="modulepreload" crossorigin href="/assets/vendor-def.js">
  <link rel="stylesheet" href="/assets/index-xyz.css">
</head>`

describe('initialScripts', () => {
  it('finds the entry script and its preloaded chunks, not styles or lazy chunks', () => {
    expect(initialScripts(html)).toEqual(['assets/index-abc.js', 'assets/vendor-def.js'])
  })
})

describe('checkBundleSize', () => {
  it('passes when the initial JavaScript is within the budget', () => {
    const dir = makeDist(html, { 'index-abc.js': 'a'.repeat(1000), 'vendor-def.js': 'b' })
    const result = checkBundleSize(dir, 10_000)
    expect(result.ok).toBe(true)
    expect(result.bytes).toBe(gzipSync('a'.repeat(1000)).length + gzipSync('b').length)
  })

  it('fails, naming the size and the budget, when it is over', () => {
    // Random-looking text barely compresses, so it is well over a 100-byte budget.
    const big = Array.from({ length: 2000 }, (_, i) => ((i * 7919) % 97).toString(36)).join('')
    const result = checkBundleSize(
      makeDist(html, { 'index-abc.js': big, 'vendor-def.js': '' }),
      100,
    )
    expect(result.ok).toBe(false)
    expect(result.message).toMatch(
      /^Initial JavaScript is [\d.]+ KB gzip, over the budget of 0\.1 KB/,
    )
  })

  it('has a budget set', () => {
    expect(BUDGET_BYTES).toBeGreaterThan(0)
  })
})
