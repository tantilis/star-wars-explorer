// Tests for the project configuration (not an app layer): the Vite server
// settings CodeSandbox depends on, and the Node version the dependencies need.
// It loads vite.config.js and reads package.json and .nvmrc from the project
// root (Vitest's working directory; plain paths, because in jsdom the global
// URL class is jsdom's, which Node's fs does not accept).
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import viteConfig from '../vite.config.js'

const config = viteConfig({ mode: 'development', command: 'serve' })
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))

// CodeSandbox serves the app from *.csb.app; Vite rejects unknown hosts with 403.
describe('dev and preview servers', () => {
  it('accept CodeSandbox preview hosts', () => {
    for (const server of [config.server, config.preview]) {
      expect(server.allowedHosts).toEqual(expect.arrayContaining(['.csb.app', '.codesandbox.io']))
    }
  })

  it('listen on localhost only, unless --host is passed', () => {
    expect(config.server.host).toBeUndefined()
    expect(pkg.scripts.dev).toBe('vite')
  })
})

// react-router needs Node >= 22.22.0 and jsdom ^22.22.2, so 22.22.2 is the floor.
describe('Node version', () => {
  it('is declared in package.json and .nvmrc (the latest 22.22 patch release)', () => {
    expect(pkg.engines.node).toBe('>=22.22.2')
    expect(readFileSync('.nvmrc', 'utf8').trim()).toBe('22.22')
  })

  it('stops npm install at once on an older Node (engine-strict)', () => {
    expect(readFileSync('.npmrc', 'utf8')).toMatch(/^engine-strict=true$/m)
  })

  it('gives CodeSandbox and other dev containers a Node 22 image', () => {
    // devcontainer.json allows comments; drop whole-line ones before parsing.
    const text = readFileSync('.devcontainer/devcontainer.json', 'utf8').replace(
      /^\s*\/\/.*$/gm,
      '',
    )
    expect(JSON.parse(text).image).toBe('mcr.microsoft.com/devcontainers/javascript-node:22')
  })
})

// The sandbox installs as CI does: npm ci follows package-lock.json and leaves
// it unchanged (npm install may rewrite it, showing it as modified).
describe('CodeSandbox setup', () => {
  it('installs with npm ci', () => {
    const tasks = JSON.parse(readFileSync('.codesandbox/tasks.json', 'utf8'))
    expect(tasks.setupTasks.map((task) => task.command)).toEqual(['npm ci'])
  })
})

// One browser policy: package.json "browserslist" states it, and the build's
// JavaScript/CSS target must match it (Tailwind CSS 4's own floor).
describe('supported browsers', () => {
  const build = viteConfig({ mode: 'production', command: 'build' }).build

  it('declares the minimum versions', () => {
    expect(pkg.browserslist).toEqual([
      'Chrome >= 111',
      'Edge >= 111',
      'Firefox >= 128',
      'Safari >= 16.4',
      'iOS >= 16.4',
    ])
  })

  it('builds for the same browsers', () => {
    expect(build.target).toEqual(['chrome111', 'edge111', 'firefox128', 'safari16.4'])
  })
})

// Hosting: Azure Static Web Apps reads public/staticwebapp.config.json (copied
// into dist/ by the build). It must route deep links to the SPA and send the
// headers a <meta> CSP can't (frame-ancestors, HSTS).
describe('static web app hosting config', () => {
  const swa = JSON.parse(readFileSync('public/staticwebapp.config.json', 'utf8'))

  it('serves index.html for every route, but never for a missing asset', () => {
    expect(swa.navigationFallback.rewrite).toBe('/index.html')
    expect(swa.navigationFallback.exclude).toEqual(expect.arrayContaining(['/assets/*']))
  })

  it('sends the security headers a meta CSP cannot', () => {
    const headers = swa.globalHeaders
    expect(headers['Content-Security-Policy']).toBe("frame-ancestors 'none'")
    expect(headers['Strict-Transport-Security']).toMatch(/^max-age=\d{8,}; includeSubDomains$/)
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['Referrer-Policy']).toBe('no-referrer')
  })

  it('isolates the window from pages it opens or is opened by', () => {
    expect(swa.globalHeaders['Cross-Origin-Opener-Policy']).toBe('same-origin')
  })

  it('turns off every powerful browser feature the app does not use', () => {
    // "feature=()" grants the feature to no origin, this page included.
    const denied = swa.globalHeaders['Permissions-Policy'].split(', ')
    for (const feature of [
      'camera',
      'microphone',
      'geolocation',
      'payment',
      'usb',
      'serial',
      'bluetooth',
      'hid',
      'midi',
      'accelerometer',
      'gyroscope',
      'magnetometer',
      'display-capture',
      'screen-wake-lock',
      'publickey-credentials-get',
      'browsing-topics',
    ]) {
      expect(denied).toContain(`${feature}=()`)
    }
  })
})

// One Node version everywhere: .nvmrc (also behind package.json "engines").
// Both CI pipelines must read it rather than repeat a version of their own.
describe('CI Node version', () => {
  it('GitHub Actions takes it from .nvmrc', () => {
    const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
    expect(workflow).toMatch(/node-version-file: \.nvmrc/)
    expect(workflow).not.toMatch(/node-version: /)
  })

  it('the Azure pipeline takes it from .nvmrc', () => {
    const pipeline = readFileSync('azure-pipelines.yml', 'utf8')
    expect(pipeline).toMatch(/cat \.nvmrc/)
    expect(pipeline).toMatch(/versionSpec: '\$\(nodeVersion\)'/)
  })
})

// Lighthouse CI gates (lighthouserc.mjs). Targets and their sources: README,
// "Performance targets". Errors fail CI; warnings are reported only.
describe('Lighthouse CI gates', async () => {
  const { default: lhci } = await import('../lighthouserc.mjs')
  const { assertions } = lhci.ci.assert
  // Three runs per page, judged on the median run, to damp run-to-run noise.
  const median = { aggregationMethod: 'median' }

  it('audits each page three times', () => {
    expect(lhci.ci.collect.numberOfRuns).toBe(3)
  })

  it('fails on any accessibility issue or a layout shift above 0.1', () => {
    expect(assertions['categories:accessibility']).toEqual(['error', { minScore: 1, ...median }])
    expect(assertions['cumulative-layout-shift']).toEqual([
      'error',
      { maxNumericValue: 0.1, ...median },
    ])
  })

  it('warns on slow paint, blocking time or a performance score below 90', () => {
    expect(assertions['largest-contentful-paint']).toEqual([
      'warn',
      { maxNumericValue: 2500, ...median },
    ])
    expect(assertions['total-blocking-time']).toEqual(['warn', { maxNumericValue: 200, ...median }])
    expect(assertions['categories:performance']).toEqual(['warn', { minScore: 0.9, ...median }])
  })
})

// The initial-JavaScript budget (scripts/check-bundle-size.js) runs after the
// build in both pipelines, so CI fails when the bundle outgrows it.
describe('JavaScript size budget', () => {
  it('has an npm script', () => {
    expect(pkg.scripts.size).toBe('node scripts/check-bundle-size.js')
  })

  it.each(['.github/workflows/ci.yml', 'azure-pipelines.yml'])('runs in %s', (file) => {
    expect(readFileSync(file, 'utf8')).toMatch(/npm run size/)
  })
})

// Type checking: TypeScript checks the JavaScript and its JSDoc (no TypeScript
// source); a type error fails the test run and both pipelines.
describe('type checking', () => {
  // jsconfig.json allows comments; drop whole-line ones before parsing.
  const jsconfig = JSON.parse(readFileSync('jsconfig.json', 'utf8').replace(/^\s*\/\/.*$/gm, ''))

  it('checks the JavaScript in src, test and e2e, at normal strictness', () => {
    expect(jsconfig.compilerOptions).toMatchObject({ checkJs: true, strict: false, noEmit: true })
    expect(jsconfig.include).toEqual(['src', 'test', 'e2e'])
  })

  it('has an npm script, which the CI test run starts with', () => {
    expect(pkg.scripts.typecheck).toBe('tsc -p jsconfig.json')
    expect(pkg.scripts['test:ci']).toMatch(/^npm run typecheck && /)
  })

  it.each(['.github/workflows/ci.yml', 'azure-pipelines.yml'])('runs in %s', (file) => {
    expect(readFileSync(file, 'utf8')).toMatch(/npm run typecheck/)
  })
})

// Supply chain: every GitHub Action is pinned to a full commit SHA (immutable),
// with the version it corresponds to in a comment; see the comment in ci.yml.
describe('GitHub Actions pinning', () => {
  // Each distinct line once: the Windows job repeats the main job's actions.
  const uses = [
    ...new Set(
      readdirSync('.github/workflows')
        .flatMap((file) => readFileSync(`.github/workflows/${file}`, 'utf8').split(/\r?\n/))
        .filter((line) => /^\s*(- )?uses:/.test(line))
        .map((line) => line.trim()),
    ),
  ]

  it('finds the workflow steps', () => {
    expect(uses.length).toBeGreaterThan(0)
  })

  it.each(uses)('pins %s to a commit SHA', (line) => {
    expect(line).toMatch(/uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/)
  })
})
