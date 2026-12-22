// Tests for the project configuration (not an app layer): the Vite server
// settings CodeSandbox depends on, and the Node version the dependencies need.
// It loads vite.config.js and reads package.json and .nvmrc from the project
// root (Vitest's working directory; plain paths, because in jsdom the global
// URL class is jsdom's, which Node's fs does not accept).
import { readFileSync } from 'node:fs'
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

// react-router needs Node >= 22.22.0 and jsdom ^22.22.2, so that is the floor.
describe('Node version', () => {
  it('is declared in package.json and .nvmrc', () => {
    expect(pkg.engines.node).toBe('>=22.22')
    expect(readFileSync('.nvmrc', 'utf8').trim()).toBe('22.22')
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
})
