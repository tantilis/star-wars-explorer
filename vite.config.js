// Build and test configuration: one file for the Vite dev server, the
// production build and Vitest (the `test` section). Also holds the build-only
// plugin that writes the Content-Security-Policy into index.html.
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * Vite plugin: adds the Content-Security-Policy and referrer policy to the
 * built index.html as <meta> tags (a static host such as CodeSandbox or Static
 * Web Apps can't always set response headers).
 *
 * Build only (`apply: 'build'`): the dev server's hot reload injects an inline
 * script and opens a websocket, which this policy would block. `vite preview`
 * serves the build, so the Playwright suite (security.spec.js) runs under the
 * real policy.
 *
 * Headers a <meta> CSP can't express (frame-ancestors, HSTS) belong on the
 * host — see the README's Security section.
 *
 * @param {string} mode Vite's mode ("production" for a build); picks which .env files are read
 * @returns {import('vite').Plugin}
 */
function contentSecurityPolicy(mode) {
  // Reads .env, .env.local, .env.[mode]... but only VITE_-prefixed variables,
  // the same ones the app sees as import.meta.env.
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // Application Insights endpoints are allowed only when telemetry is configured
  // (regional ingestion hosts, plus the older global endpoint). Without a
  // connection string the policy allows no telemetry host at all.
  const telemetry = env.VITE_APPINSIGHTS_CONNECTION_STRING
    ? ' https://*.in.applicationinsights.azure.com https://dc.services.visualstudio.com'
    : ''
  const policy = [
    // Fallback for any resource type not listed below: this origin only.
    "default-src 'self'",
    // Where fetch may go: this origin, the Star Wars API, and telemetry if configured.
    `connect-src 'self' https://swapi.info${telemetry}`,
    // Images from this origin, plus data: URIs (Vite inlines assets under 4 KB that way).
    "img-src 'self' data:",
    "font-src 'self' data:", // small font files are inlined by the build
    "style-src 'self' 'unsafe-inline'", // Radix positions popovers with inline styles
    // Only the bundled scripts: no inline <script>, no eval, no third-party
    // script hosts. This is the main defence against injected script (XSS).
    "script-src 'self'",
    // An injected <base> tag can't redirect the app's relative URLs elsewhere.
    "base-uri 'self'",
    // Forms can only submit to this origin.
    "form-action 'self'",
    // No plugins (<object>, <embed>).
    "object-src 'none'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        // First in <head>, so the policy is in force before anything else loads.
        injectTo: 'head-prepend',
      },
      {
        // Never send a Referer header to other origins (the API, telemetry), so
        // they can't see which page the user is on. httpSwapiClient also sets
        // referrerPolicy on each request; this covers everything else.
        tag: 'meta',
        attrs: { name: 'referrer', content: 'no-referrer' },
        injectTo: 'head-prepend',
      },
    ],
  }
}

/** Preview domains CodeSandbox serves the app from (see server.allowedHosts). */
const CODESANDBOX_HOSTS = ['.csb.app', '.codesandbox.io']

// One config for the dev server, the production build and Vitest. The function
// form receives the mode, which the CSP plugin needs to read the right .env files.
export default defineConfig(({ mode }) => ({
  // react: JSX and fast refresh; tailwindcss: compiles the utility classes.
  plugins: [react(), tailwindcss(), contentSecurityPolicy(mode)],
  resolve: {
    // `@/` always means `src/`, so imports don't depend on file depth
    // (jsconfig.json maps the same alias for the editor).
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  // The oldest browsers the build supports, matching package.json
  // "browserslist" and Tailwind CSS 4's own requirements (it relies on
  // cascade layers, @property and color-mix()). Syntax newer than these is
  // lowered; nothing older is promised. README "Supported browsers".
  build: {
    target: ['chrome111', 'edge111', 'firefox128', 'safari16.4'],
  },
  // Dev server (npm run dev) and production preview (npm run preview).
  // They listen on localhost only; CodeSandbox's tasks pass --host to listen on
  // all interfaces inside its container (.codesandbox/tasks.json).
  // allowedHosts: Vite answers 403 "Blocked request" to any Host header it
  // doesn't know (protection against DNS rebinding). CodeSandbox serves the
  // app from <id>-5173.csb.app (and older *.codesandbox.io preview hosts), so
  // those domains (a leading dot means any subdomain) are allowed.
  server: {
    port: 5173,
    allowedHosts: CODESANDBOX_HOSTS,
  },
  preview: {
    allowedHosts: CODESANDBOX_HOSTS,
  },
  // Vitest reads this section.
  test: {
    // jsdom: a simulated browser DOM inside Node, so components render without a real browser.
    environment: 'jsdom',
    // Per-test limit (default 5 s). Integration tests render the whole app and
    // run axe; under load they need more than 5 s, so allow 15 s.
    testTimeout: 15_000,
    // Runs before every test file: jest-dom matchers, MSW, jsdom gaps.
    setupFiles: ['test/setup.js'],
    // Unit tests sit next to their source in src/; integration tests live in test/.
    include: ['src/**/*.test.{js,jsx}', 'test/**/*.test.{js,jsx}'],
    // e2e/ belongs to Playwright, which has its own runner.
    exclude: ['e2e/**', 'node_modules/**'],
    coverage: {
      // v8: Node's built-in coverage, no code instrumentation step.
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      // Not measured: the tests themselves, the bootstrap file, and generated shadcn/ui code.
      exclude: ['src/**/*.test.{js,jsx}', 'src/main.jsx', 'src/components/ui/**'],
      // text-summary for the console, html to browse, cobertura for Azure DevOps'
      // coverage tab, lcov for other coverage tools.
      reporter: ['text-summary', 'html', 'cobertura', 'lcov'],
      // Coverage gate: the run (and CI) fails if any figure drops below these.
      // Set a little under the current numbers (lines ~98, statements ~96.6,
      // branches ~95, functions ~94), so a real drop fails but noise doesn't.
      thresholds: { lines: 95, statements: 95, branches: 90, functions: 93 },
    },
  },
}))
