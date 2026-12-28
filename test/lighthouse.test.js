// Proves Lighthouse CI's server start (lighthouserc.mjs) behaves: LHCI runs
// startServerCommand through a shell and waits until its output matches
// startServerReadyPattern (a case-insensitive regex). If the pattern never
// matches it only warns after a timeout and audits anyway, so the pattern must
// match the real output, including under CI, where Vite colours its output
// (the "CI" variable turns colours on) and splits the URL with ANSI codes.
// If the command exits first (a busy port with --strictPort), LHCI fails.
// Each test serves a throwaway folder on a free port, so it needs no build.
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const { collect } = (await import('../lighthouserc.mjs')).default.ci
const CONFIG_PORT = '4174'
const WINDOWS = process.platform === 'win32'

// A folder with an index.html for `vite preview --outDir` to serve.
const site = mkdtempSync(path.join(tmpdir(), 'lhci-ready-'))
writeFileSync(path.join(site, 'index.html'), '<!doctype html><title>ok</title>')
afterAll(() => rmSync(site, { recursive: true, force: true }))

/** A port nothing is listening on. */
function freePort() {
  return new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      // Cast: a TCP server's address() is an AddressInfo (a string only for pipes).
      const { port } = /** @type {import('node:net').AddressInfo} */ (server.address())
      server.close(() => resolve(String(port)))
    })
  })
}

/**
 * Run the configured command on `port`, as LHCI does, until its output
 * matches the configured pattern ("ready"), the command exits ("exited") or
 * 20 s pass ("timeout"). The process tree is then stopped by its PID.
 */
function startLikeLhci(port) {
  const command = `${collect.startServerCommand.replaceAll(CONFIG_PORT, port)} --outDir ${site}`
  const pattern = new RegExp(collect.startServerReadyPattern.replaceAll(CONFIG_PORT, port), 'i')
  // CI=true: colours on, as on the CI runners.
  const child = spawn(command, {
    shell: true,
    detached: !WINDOWS,
    env: { ...process.env, CI: 'true' },
  })
  return new Promise((resolve) => {
    let output = ''
    const finish = (result) => {
      clearTimeout(timer)
      try {
        // The shell, npm and Vite: a process group on POSIX; Windows has no groups.
        if (WINDOWS) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'])
        else process.kill(-child.pid)
      } catch {
        // Already gone.
      }
      resolve({ result, output })
    }
    const timer = setTimeout(() => finish('timeout'), 20_000)
    const onData = (chunk) => {
      output += chunk
      if (pattern.test(String(chunk))) finish('ready')
    }
    child.stdout.on('data', onData)
    child.stderr.on('data', onData)
    child.on('exit', (code) => code !== 0 && finish('exited'))
  })
}

describe('Lighthouse CI server start', () => {
  it("matches only Vite's server address line, not its port warnings", () => {
    const pattern = new RegExp(collect.startServerReadyPattern, 'i')
    expect(pattern.test('  ➜  Local:   http://localhost:4174/')).toBe(true)
    // Printed when another server holds the port on a wildcard address: the
    // page at localhost:4174 may then be that other server's, so not ready.
    const warning =
      'Port 4174 is in use on a wildcard address, but localhost:4174 is available. ' +
      'There may be another server running on a wildcard IP on port 4174.'
    expect(pattern.test(warning)).toBe(false)
  })

  it('recognises the preview server as ready, with CI colours on', async () => {
    // The whole result, so a failure also shows what the server printed.
    expect(await startLikeLhci(await freePort())).toMatchObject({ result: 'ready' })
  }, 30_000)

  it('fails at once when the port is taken, instead of auditing another server', async () => {
    const port = await freePort()
    // Bound to "localhost", as another preview server would be, so the port is
    // taken at the address Vite resolves localhost to (127.0.0.1 or ::1).
    const squatter = createServer().listen(Number(port), 'localhost')
    await new Promise((resolve) => squatter.on('listening', resolve))
    try {
      expect(await startLikeLhci(port)).toMatchObject({
        result: 'exited',
        output: expect.stringMatching(/already in use/i),
      })
    } finally {
      squatter.close()
    }
  }, 30_000)
})
