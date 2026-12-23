// Tests for the production-readiness review in docs/readiness (documentation, not
// an app layer). The review cites code by file and line range and links each
// citation to that file on main, so the citations must move with the code:
// every cited file must exist, every range must lie inside its file, and every
// range must still contain its anchor text (ANCHORS in docs/readiness/data.js).
// When code moves under a citation, this test names it, and the range in
// data.js is corrected. It also checks the review's structure, and that the
// review stays out of the app's build.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import viteConfig from '../vite.config.js'

// data.js is a classic script (so the page opens from disk); evaluate it on its
// own and take the declarations the checks need.
const data = runInNewContext(
  readFileSync('docs/readiness/data.js', 'utf8') +
    '\n;({ TRACKER, MILESTONES, CELLS, SEC_ROWS, SEC_CELLS, PERF_CELLS, TARGETS_README, ANCHORS })',
)

/** @typedef {{ key: string, path: string, from: number, to: number }} Citation */
/** @type {Citation[]} */
const citations = []
/** @type {string[]} cited without lines */
const wholeFiles = []
/** @param {string} path @param {number} from @param {number} to */
function cite(path, from, to) {
  if (!from) wholeFiles.push(path)
  else
    citations.push({
      key: from === to ? `${path}#${from}` : `${path}#${from}-${to}`,
      path,
      from,
      to,
    })
}

// Tracker evidence: [label, target]; a target is a URL, 'CI', or 'path#from-to'.
for (const item of data.TRACKER) {
  for (const [, target] of item.ev) {
    if (target === 'CI' || /^https?:/.test(target)) continue
    const [, path, from, to] = /^([^#]+)(?:#(\d+)(?:-(\d+))?)?$/.exec(target)
    cite(path, Number(from ?? 0), Number(to ?? from ?? 0))
  }
}
// Matrix references: [path, from, to, text] wherever they sit; 'CI' and 'NOTE' are not files.
/** @param {unknown} value */
function walk(value) {
  if (Array.isArray(value)) {
    const [path, from, to] = value
    if (
      value.length === 4 &&
      typeof path === 'string' &&
      typeof from === 'number' &&
      typeof to === 'number'
    ) {
      if (path !== 'CI' && path !== 'NOTE') cite(path, from, to)
    } else value.forEach(walk)
  } else if (value && typeof value === 'object') Object.values(value).forEach(walk)
}
walk([data.CELLS, data.SEC_ROWS, data.SEC_CELLS, data.PERF_CELLS])
const [targetsPath, targetsFrom, targetsTo] = data.TARGETS_README
cite(targetsPath, targetsFrom, targetsTo)

/** @type {Map<string, string[]>} */
const files = new Map()
/** @param {string} path */
function lines(path) {
  if (!files.has(path)) {
    const text = readFileSync(path, 'utf8')
    files.set(path, (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n'))
  }
  return files.get(path)
}

describe('readiness review citations', () => {
  it('cite only files that exist', () => {
    const paths = [...new Set([...citations.map((c) => c.path), ...wholeFiles])]
    expect(paths.filter((path) => !existsSync(path))).toEqual([])
  })

  it('cite line ranges that lie inside their files', () => {
    const outside = citations.filter(
      (c) => existsSync(c.path) && (c.from < 1 || c.from > c.to || c.to > lines(c.path).length),
    )
    expect(outside.map((c) => `${c.key} (file has ${lines(c.path).length} lines)`)).toEqual([])
  })

  it('still contain their anchor text inside the cited lines', () => {
    const wrong = citations
      .filter((c) => existsSync(c.path))
      .filter((c) => {
        const anchor = data.ANCHORS[c.key]
        return (
          anchor === undefined ||
          !lines(c.path)
            .slice(c.from - 1, c.to)
            .join('\n')
            .includes(anchor)
        )
      })
      .map((c) => `${c.key}: ${JSON.stringify(data.ANCHORS[c.key] ?? 'no anchor')}`)
    expect([...new Set(wrong)]).toEqual([])
  })

  it('have no anchors left over from removed citations', () => {
    const keys = new Set(citations.map((c) => c.key))
    expect(Object.keys(data.ANCHORS).filter((key) => !keys.has(key))).toEqual([])
  })
})

describe('readiness review structure', () => {
  const ids = data.TRACKER.map((item) => item.id)

  it('gives every tracker item its own id', () => {
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('puts every tracker item in exactly one roadmap milestone', () => {
    const placed = data.MILESTONES.flatMap((milestone) => milestone.ids)
    expect(ids.filter((id) => placed.filter((p) => p === id).length !== 1)).toEqual([])
  })

  it('names only tracker items that exist', () => {
    const named = [
      ...data.MILESTONES.flatMap((milestone) => milestone.ids),
      ...[...data.CELLS, ...data.SEC_CELLS, ...data.PERF_CELLS].flatMap((cell) => cell.tr ?? []),
    ]
    expect(named.filter((id) => !ids.includes(id))).toEqual([])
  })
})

describe('readiness review and the app build', () => {
  const build = viteConfig({ mode: 'production', command: 'build' })

  it('is not an input of the build: index.html stays the only HTML entry', () => {
    // No rollupOptions.input means Vite builds the root index.html alone.
    expect(build.build.rollupOptions?.input).toBeUndefined()
    expect(build.root).toBeUndefined()
  })

  it('is not copied into dist through public/', () => {
    expect(build.publicDir).toBeUndefined()
    const published = readdirSync('public', { recursive: true }).map(String)
    expect(published.filter((name) => /readiness|docs/.test(name))).toEqual([])
  })
})
