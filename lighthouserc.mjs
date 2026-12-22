// Lighthouse CI (`npm run lighthouse`, and a CI step): builds nothing itself;
// serves dist/ with `vite preview` and audits four pages on Lighthouse's mobile
// profile: a 412 x 823 phone screen, simulated slow 4G (150 ms round trip,
// 1.6 Mbps) and a 4x slower CPU (github.com/GoogleChrome/lighthouse, file
// docs/throttling.md). Every target below, with the page that sets it, is
// listed in the README section "Performance targets".
//
// Errors fail CI. Warnings are reported but don't fail it: those metrics
// depend on the live swapi.info API's response time and vary from run to run,
// so a hard gate would fail builds for reasons outside this code.
const median = { aggregationMethod: 'median' } // judged on the median of the runs

export default {
  ci: {
    collect: {
      // NO_COLOR keeps Vite's "Local: http://localhost:4174/" line free of
      // colour codes, which in CI split the port and stopped the ready pattern
      // matching (test/lighthouse.test.js). --strictPort: a busy port fails.
      // The pattern includes "http://" so that only that line matches, not the
      // warning "Port 4174 is in use on a wildcard address, but localhost:4174
      // is available", printed when another server may answer instead.
      startServerCommand: 'NO_COLOR=1 npm run preview -- --port 4174 --strictPort',
      startServerReadyPattern: 'http://localhost:4174',
      url: [
        'http://localhost:4174/',
        'http://localhost:4174/films/1',
        'http://localhost:4174/people/1',
        'http://localhost:4174/favorites',
      ],
      // Three runs per page; assertions use the median run.
      numberOfRuns: 3,
      settings: {
        onlyCategories: ['accessibility', 'best-practices', 'performance', 'seo'],
        chromeFlags: '--headless=new --no-sandbox',
      },
    },
    assert: {
      assertions: {
        // Accessibility score 100: the project's own bar (WCAG 2.2 AA target).
        'categories:accessibility': ['error', { minScore: 1, ...median }],
        // CLS <= 0.1: Core Web Vitals "good" (web.dev/articles/cls). Error: it is
        // under this code's control (no API timing involved).
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1, ...median }],
        // LCP <= 2.5 s: Core Web Vitals "good" (web.dev/articles/lcp). Warn: on
        // a detail page the largest content is the API's data, so LCP includes a
        // round trip to the third-party swapi.info under simulated slow 4G; the
        // detail pages measure about 3.5 s (README, Performance).
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500, ...median }],
        // TBT <= 200 ms: Lighthouse's "fast" band on mobile
        // (developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time).
        // The lab stand-in for INP. Warn: CPU timing varies between runners.
        'total-blocking-time': ['warn', { maxNumericValue: 200, ...median }],
        // Performance >= 90: Lighthouse's "good" band
        // (developer.chrome.com/docs/lighthouse/performance/performance-scoring).
        // Warn: it combines the metrics above, LCP included.
        'categories:performance': ['warn', { minScore: 0.9, ...median }],
      },
    },
    upload: { target: 'filesystem', outputDir: 'lighthouse-report' },
  },
}
