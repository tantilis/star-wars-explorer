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
