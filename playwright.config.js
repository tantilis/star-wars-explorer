// End-to-end tests in a real browser against the production build.
// Projects:
// - mocked-*: Chromium desktop, tablet and phone, Firefox, WebKit (desktop
//   Safari's engine) and mobile Safari. The API is served from test/fixtures
//   by page.route, so results are deterministic (these gate CI);
// - live: a few smoke tests against the real swapi.info (proves real-time access).
// `npm run e2e` runs every mocked-* project; `npm run e2e:live` runs live.
import { defineConfig, devices } from '@playwright/test'

// Vite's preview port, kept apart from the dev server (5173) and Lighthouse (4174).
const PORT = 4173

export default defineConfig({
  testDir: 'e2e/specs',
  // Tests run in parallel even within one file; each gets its own browser context.
  fullyParallel: true,
  // In CI (process.env.CI is set by GitHub Actions and azure-pipelines.yml), a
  // stray test.only fails the run instead of silently skipping the rest.
  forbidOnly: !!process.env.CI,
  // One retry in CI absorbs a rare flaky run; locally a failure should show at once.
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'], // console output
    ['html', { open: 'never' }], // browsable report in playwright-report/
    ['junit', { outputFile: 'test-results/e2e-junit.xml' }], // published by azure-pipelines.yml
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Keep a trace (DOM snapshots, network, console) only for failed tests.
    trace: 'retain-on-failure',
  },
  // Playwright starts the app itself: a production build served by `vite
  // preview`, so the tests exercise what ships, including the CSP meta tag.
  webServer: {
    // --strictPort: fail if the port is taken rather than quietly use another.
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Locally, reuse a preview that is already running; CI always starts fresh.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000, // the build runs first
  },
  projects: [
    // Desktop, tablet and phone. All skip live.spec.js; specs that need a desktop
    // (keyboard, fixed-viewport checks) skip themselves when isMobile is true.
    { name: 'mocked-chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /live/ },
    // Tablet: iPad (gen 7) is 810 × 1080 with touch, between the sm (640) and
    // lg (1024) breakpoints. Its preset defaults to WebKit, which already runs
    // in mocked-webkit and mocked-mobile-safari; here the same device is
    // emulated in Chromium, so the tablet layout is covered on Chrome too.
    {
      name: 'mocked-tablet',
      use: { ...devices['iPad (gen 7)'], browserName: 'chromium' },
      testIgnore: /live/,
    },
    // Phone (Pixel 7: 412 × 839, touch, mobile user agent).
    { name: 'mocked-mobile', use: { ...devices['Pixel 7'] }, testIgnore: /live/ },
    // The other two browser engines, so the app is proven beyond Chromium:
    // Firefox (Gecko) and WebKit, the engine of Safari. Playwright's WebKit
    // build approximates Safari; it is not Apple's Safari on a real device.
    { name: 'mocked-firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: /live/ },
    { name: 'mocked-webkit', use: { ...devices['Desktop Safari'] }, testIgnore: /live/ },
    // Mobile Safari: iPhone 14 (390 × 664, touch) on WebKit.
    { name: 'mocked-mobile-safari', use: { ...devices['iPhone 14'] }, testIgnore: /live/ },
    // Only live.spec.js, against the real API.
    { name: 'live', use: { ...devices['Desktop Chrome'] }, testMatch: /live\.spec\.js/ },
  ],
})
