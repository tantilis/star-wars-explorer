// End-to-end tests in a real browser against the production build.
// Projects:
// - mocked-chromium / mocked-mobile: the API is served from test/fixtures by
//   page.route, so results are deterministic (these gate CI);
// - live: a few smoke tests against the real swapi.info (proves real-time access).
import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  testDir: 'e2e/specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/e2e-junit.xml' }],
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'mocked-chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /live/ },
    { name: 'mocked-mobile', use: { ...devices['Pixel 7'] }, testIgnore: /live/ },
    { name: 'live', use: { ...devices['Desktop Chrome'] }, testMatch: /live\.spec\.js/ },
  ],
})
