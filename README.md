# Star Wars Explorer

[![CI](https://github.com/tantilis/star-wars-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/tantilis/star-wars-explorer/actions/workflows/ci.yml)

A React master/detail app over the live [Star Wars API](https://swapi.info): the films on the
master page; a film's facts, opening crawl, characters, planets, starships, vehicles and species
on the detail page; a character bio in a side sheet, plus full pages for every character, planet,
starship, vehicle and species. Favorites persist between visits, and the film search is a
validated form whose filters live in the URL.

All data is fetched live at runtime from `https://swapi.info/api` (e.g. `/films`, `/people/1`).
Nothing is bundled or hard-coded; mocks exist only in the tests.

## Run it

Requires Node 22.22.2 or later (`.nvmrc`; React Router and jsdom need it). On an older Node,
`npm install` stops at once with an "Unsupported engine" error (`engine-strict` in `.npmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command                             | What it does                                                                                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                          | Unit, UI and integration tests (Vitest)                                                                                                       |
| `npm run coverage`                  | The same, with a coverage report in `coverage/`                                                                                               |
| `npm run e2e`                       | Playwright end-to-end tests against the production build, API mocked (Chromium desktop, tablet and phone; Firefox; WebKit desktop and iPhone) |
| `npm run e2e:live`                  | Playwright smoke tests against the real swapi.info                                                                                            |
| `npm run lighthouse`                | Lighthouse CI; fails unless the accessibility score is 100                                                                                    |
| `npm run lint`                      | oxlint (React hooks rules, no `dangerouslySetInnerHTML`, …)                                                                                   |
| `npm run build` / `npm run preview` | Production build and a local server for it                                                                                                    |

First Playwright run: `npx playwright install chromium firefox webkit` (on Linux, add `--with-deps`
to install the system libraries the browsers need; that step uses sudo).

**CodeSandbox** (import the repository as a Devbox):

1. Open the sandbox. It builds from `.devcontainer/devcontainer.json` (a Node 22 image, so the
   Node version is right) and runs `npm install`.
2. The **Dev server** task starts automatically (`npm run dev -- --host`, port 5173) and the
   preview opens.
3. Run the tests with the **Unit, UI and integration tests** task (`npm test`). The **Production
   preview** task builds and serves the production build (port 4173).

The tasks are defined in `.codesandbox/tasks.json`. The servers listen on localhost unless `--host`
is passed, and accept CodeSandbox's preview domains (`*.csb.app`, `*.codesandbox.io`;
`allowedHosts` in `vite.config.js`). The Playwright end-to-end tests and Lighthouse run in GitHub
Actions instead: their browsers need system packages the sandbox doesn't have. See the
[latest CI runs](https://github.com/tantilis/star-wars-explorer/actions/workflows/ci.yml).

## Stack

Vite 8 · React 19 (JavaScript, JSX) · React Router 8 · TanStack Query 5 · Tailwind CSS 4 +
shadcn/ui (Radix) · zod · react-hook-form · lucide icons · Vitest 5 + Testing Library + MSW 3 ·
Playwright + axe-core · Lighthouse CI · GitHub Actions (and an Azure DevOps pipeline).

## Architecture

Layers, each with one job; dependencies point inwards only.

```
  pages/        route components: compose hooks + components (FilmsPage, FilmDetailPage, ...)
    │
    ├── components/   presentational: props in, markup out, never fetch (FilmCard, RelatedList, ...)
    │
    └── hooks/        data access via TanStack Query (useFilms, useResource, useResources)
          │
          api/        SwapiClient contract + HTTP implementation (timeouts, typed errors, validation)
          │
          domain/     schemas, ids, formatters, sorting/filtering — pure functions, no React

  resources/registry.js   describes each SWAPI kind (fields, relations, routes) for the generic pages
  favorites/              favorites state: pure reducer + storage behind a FavoritesStore contract
  telemetry/              optional telemetry behind a Telemetry contract
  app/                    providers, routes, error boundary
```

Every dependency a component needs (API client, favorites store, telemetry, query cache) is
provided through React context by `app/AppProviders.jsx`, and each can be injected, which is
how the tests swap in fakes.

### SOLID, file by file

- **Single responsibility:** `api/httpSwapiClient.js` only talks HTTP; `domain/format.js` only
  formats; `hooks/` only fetch and cache; `components/` only render; `pages/` only compose. No
  component both fetches and renders (`pages/RelatedResources.jsx` is the container that feeds
  the presentational `components/RelatedList.jsx`).
- **Open/closed:** `resources/registry.js` describes each kind of record. One generic
  `pages/ResourceDetailPage.jsx` renders people, planets, starships, vehicles and species; a new
  kind or field is a registry entry, not a page change.
- **Liskov substitution:** every SWAPI record has `url`, `created` and `edited`, so related lists
  and links accept a record of any kind. Favorites are deliberately narrower: only films and
  people. The real client and the test fake are interchangeable; the contract tests
  (`*.contract.test.js`) prove it, as do the two `FavoritesStore` implementations.
- **Interface segregation:** small contracts: `SwapiClient` has three methods; each hook returns
  only what its callers use (`useFilms`: `{ films, isLoading, isRetrying, error, retry }`;
  `useResource`: `{ data, isLoading, isRetrying, error, retry }`; `useResources`:
  `{ items, isLoading }`); components take just the props they render.
- **Dependency inversion:** components and hooks depend on the `SwapiClient`, `FavoritesStore`
  and `Telemetry` contracts (JSDoc `@typedef`s), never on `fetch`, `localStorage` or a vendor
  SDK. `app/AppProviders.jsx` picks the implementations.

### Design decisions and trade-offs

- **Per-record fetching** (`/people/1`, as the brief's example) with a session cache, rather than
  downloading whole collections. A film page loads only the characters it lists, in parallel; a
  character shared by several films is fetched once. Trade-off: more requests on a cold film page
  (the alternative, one `/people` call of ~45 KB, would be fewer requests but more data up front).
- **`staleTime: Infinity`:** SWAPI data never changes, so a record is fetched once per session.
  Retries: 2 for network errors and 5xx; none for 4xx or timeouts (a timeout has already made the
  user wait 10 s). The page's Try again button retries any failure by hand.
- **One failure never hides the rest:** each linked record is its own query; a failed one shows an
  inline "Couldn't load this character" with its own retry.
- **Validated at the boundary:** every response is checked against a zod schema; a mismatch
  becomes a clear "unexpected data" error instead of a broken page.
- **JavaScript with JSDoc:** the public contracts are documented as JSDoc types (editor help);
  runtime safety comes from the zod schemas and the contract tests.
- **Bio in a side sheet** keeps the film in view; "View full profile" opens the full page.

## Testing

Written test-first. Four layers, all run in CI:

| Layer       | Tool                           | Tests                                                          | What it covers                                                                                                                                                                                                                                                                  |
| ----------- | ------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest                         | 201                                                            | domain (ids, formatters, sorting, search rules, schemas), API client (success, 404, 5xx, network, timeout, abort, invalid JSON, schema mismatch, allowlist), registry, hooks (with a fake client), favorites reducer/stores, telemetry, contract tests                          |
| UI          | Vitest + Testing Library       | 35                                                             | every component in isolation: states, keyboard use, focus return, accessible names, and an axe check                                                                                                                                                                            |
| Integration | Vitest + Testing Library + MSW | 56                                                             | whole pages wired to the real client with the network mocked: list → film → bio → profile, search and URL round-trip, deep links, not-found routes, API errors and retry, partial failures, stale-data guard, favorites across a reload, live updates without reload, telemetry |
| End-to-end  | Playwright                     | 81 per mocked project (six projects, run counts below), 2 live | the built app in Chromium, Firefox and WebKit: journeys, errors, accessibility scans, keyboard-only use, breakpoint matrix, live resize and rotation, live updates, reflow/zoom/text spacing, reduced motion, CSP                                                               |

End-to-end runs per mocked project (ran / skipped by design): Chromium desktop 80 / 1, tablet
44 / 37, phone 43 / 38, Firefox 79 / 2, WebKit 79 / 2, mobile Safari 42 / 39. The skips are
deliberate: the keyboard journey and the desktop breakpoint matrix don't run on touch devices,
rotation only runs on them, and the layout-shift check needs Chromium's Layout Instability API.

Coverage is about 98 % of lines, 97 % of statements, 95 % of branches and 95 % of functions
(`npm run coverage`). It is gated: the run, and so CI, fails if coverage drops below 95 % of
lines or statements, 90 % of branches or 93 % of functions (`coverage.thresholds` in
`vite.config.js`). Queries in the tests use roles and labels
(`getByRole`, `getByLabelText`), which doubles as an accessibility check.

## Accessibility

**Target:** Section 508 (which incorporates WCAG 2.0 A/AA), tested against **WCAG 2.2 AA**.

What the app does:

- Semantic landmarks (header, nav, main, footer), one `h1` per page, ordered headings, facts as
  description lists, real buttons and links, `lang="en"`.
- Keyboard: skip link, visible gold focus ring on everything, no traps; the character sheet traps
  focus while open, closes on Escape and returns focus to the button that opened it.
- Route changes: the page title updates ("A New Hope — Star Wars Explorer"), focus moves to the
  new heading and a polite live region announces it.
- Status messages: loading, result counts ("3 films match"), errors and favorite counts are
  announced (`role="status"`, `role="alert"`, `aria-live`).
- Motion: the opening crawl has a Pause/Play button and is plain text when "reduce motion" is on;
  the starfield is static.
- Visual: text contrast of 4.5:1 or more everywhere, most text 7:1 or more (gold on navy is about
  16:1); form borders and focus ring 3:1 or more; reflows at 320 px; works at 200 % zoom and with increased text spacing; controls are
  at least 24 × 24 px; forced-colors (high contrast) mode supported.
- Forms: visible labels; errors tied to their field (`aria-invalid`, `aria-describedby`), an error
  summary announced on submit, focus moved to the first invalid field.

Automated checks:

- axe-core in every component and page test (Vitest), expecting zero violations of any impact
  (contrast is checked in the browser, where colors are real).
- Playwright: axe scans of every page and state (list, loading, empty search, invalid search, each
  detail tab, sheet open, every resource page, favorites, not found, API error) with the tags
  `section508`, `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, expecting `[]`; a
  keyboard-only journey; focus visibility; 320 px reflow; 200 % zoom; text spacing; reduced
  motion; target size.
- Lighthouse CI: the accessibility score must be 100 on the films list, a film, a character and
  favorites (it is 100 on all four).

### Conformance by WCAG 2.2 AA area

Every WCAG 2.2 level A and AA success criterion, grouped by area. 4.1.1 Parsing is obsolete in
WCAG 2.2 and left out.

| Area (success criteria)                                                 | How it is met                                                                                                                                                                                                              | Automated evidence                                                                              | Manual verification                                    |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Text alternatives (1.1.1)                                               | Decorative numerals, starfield and icons are `aria-hidden`; icon-only controls have accessible names                                                                                                                       | axe on every page and state (`accessibility.spec.js`), axe in component tests                   | Screen-reader pass pending                             |
| Time-based media (1.2.1 to 1.2.5)                                       | Not applicable: the app has no audio or video                                                                                                                                                                              | —                                                                                               | —                                                      |
| Structure and relationships (1.3.1, 1.3.2, 2.4.6)                       | Landmarks, one `h1`, ordered headings, description lists, labelled lists and tabs                                                                                                                                          | axe page rules (`landmark-one-main`, `page-has-heading-one`, `region`) in Vitest and Playwright | Screen-reader pass pending                             |
| Sensory characteristics (1.3.3)                                         | No instruction relies on shape, position or sound; errors name their field                                                                                                                                                 | `FilmSearchForm.test.jsx`                                                                       | —                                                      |
| Orientation and reflow (1.3.4, 1.4.10)                                  | Works in both orientations; one column at 320 px with no sideways scrolling                                                                                                                                                | `resize.spec.js` (rotation), `responsive.spec.js` (320 px reflow), `breakpoints.spec.js`        | Visual review at 1440, 390 and 320 px done             |
| Identify input purpose (1.3.5)                                          | Not applicable: no field asks for information about the user                                                                                                                                                               | —                                                                                               | —                                                      |
| Use of color (1.4.1)                                                    | Color is never the only cue: the current section and links in text are underlined, a favorite's star is filled (and `aria-pressed`), errors are written out                                                                | axe (`link-in-text-block`), `FavoriteToggle.test.jsx`                                           | Visual review done                                     |
| Audio control (1.4.2)                                                   | Not applicable: no audio                                                                                                                                                                                                   | —                                                                                               | —                                                      |
| Contrast (1.4.3, 1.4.11)                                                | Text 4.5:1 or more (most 7:1), borders and focus ring 3:1 or more                                                                                                                                                          | axe `color-contrast` in the browser on every page and state                                     | Visual review done                                     |
| Resize, zoom and text spacing (1.4.4, 1.4.12)                           | Relative units; no clipped text at 200 % zoom or with increased spacing                                                                                                                                                    | `responsive.spec.js`                                                                            | —                                                      |
| Images of text (1.4.5)                                                  | None: even the episode numerals are real text in a web font                                                                                                                                                                | `numerals.spec.js`                                                                              | —                                                      |
| Content on hover or focus (1.4.13)                                      | Nothing appears on hover or focus (no tooltips or popovers); hover only changes colors                                                                                                                                     | Nothing to test                                                                                 | Visual review done                                     |
| Keyboard (2.1.1, 2.1.2)                                                 | Everything is a native control or a Radix widget; the sheet traps focus only while open and closes on Escape                                                                                                               | `keyboard.spec.js` (full journey by keyboard only)                                              | Done by the automated journey; no separate manual pass |
| Character key shortcuts (2.1.4)                                         | None: the app defines no single-key shortcuts                                                                                                                                                                              | —                                                                                               | —                                                      |
| Timing adjustable (2.2.1)                                               | No time limits on the user; a request timeout only ends a wait                                                                                                                                                             | —                                                                                               | —                                                      |
| Pause, stop, hide (2.2.2, 2.3.3)                                        | The crawl has Pause/Play; with reduced motion it is static text                                                                                                                                                            | `responsive.spec.js`, `OpeningCrawl.test.jsx`                                                   | —                                                      |
| Three flashes (2.3.1)                                                   | Nothing flashes; the starfield is static                                                                                                                                                                                   | —                                                                                               | —                                                      |
| Bypass blocks and page titles (2.4.1, 2.4.2)                            | Skip link to `<main>`; a title per page                                                                                                                                                                                    | `keyboard.spec.js`, page tests                                                                  | —                                                      |
| Focus order and visibility (2.4.3, 2.4.7, 2.4.11)                       | Focus moves to the new heading on navigation and after Try again, to the loaded item after an inline Retry, back to the opener when the sheet closes; a gold focus ring, and no sticky header to cover the focused element | `keyboard.spec.js`, `retryFocus.test.jsx`, `filmDetail.test.jsx`                                | —                                                      |
| Link purpose (2.4.4)                                                    | Every link names its target ("A New Hope", "View full profile", a record's name); repeated buttons name theirs ("Retry loading character", "Favorite A New Hope")                                                          | axe (`link-name`, `button-name`), Testing Library queries by name                               | Screen-reader pass pending                             |
| Multiple ways (2.4.5)                                                   | Main navigation, search, and links between related records                                                                                                                                                                 | Page and journey tests                                                                          | —                                                      |
| Pointer input (2.5.1, 2.5.2, 2.5.4, 2.5.7)                              | Single clicks or taps on native buttons and links (which act on release); no gestures, device motion or dragging                                                                                                           | —                                                                                               | —                                                      |
| Labels and names (2.5.3, 3.3.2)                                         | Visible labels on every field, accessible names that contain the visible text                                                                                                                                              | `FilmSearchForm.test.jsx`, axe                                                                  | —                                                      |
| Target size (2.5.8)                                                     | Controls at least 24 × 24 px (most 44 px)                                                                                                                                                                                  | `responsive.spec.js`                                                                            | —                                                      |
| Language (3.1.1)                                                        | `lang="en"`                                                                                                                                                                                                                | axe `html-has-lang`                                                                             | —                                                      |
| Language of parts (3.1.2)                                               | Not applicable: all content is in English                                                                                                                                                                                  | —                                                                                               | —                                                      |
| On focus and on input (3.2.1, 3.2.2)                                    | Focus never changes the page; editing a field never searches by itself (only Search or Enter); a tab only switches its panel                                                                                               | `FilmSearchForm.test.jsx`, `reactive.test.jsx`                                                  | —                                                      |
| Consistent navigation (3.2.3)                                           | The same header, navigation and footer on every page                                                                                                                                                                       | Page tests                                                                                      | —                                                      |
| Consistent identification (3.2.4)                                       | The same control has the same name on every page                                                                                                                                                                           | Testing Library queries by name                                                                 | —                                                      |
| Consistent help (3.2.6)                                                 | Not applicable: the app offers no help mechanism (contact details, chat)                                                                                                                                                   | —                                                                                               | —                                                      |
| Error handling (3.3.1, 3.3.3)                                           | Field errors tied with `aria-invalid` and `aria-describedby`, a summary whose links focus each field, focus on the first invalid field                                                                                     | `FilmSearchForm.test.jsx`, `keyboard.spec.js`                                                   | —                                                      |
| Error prevention, redundant entry, authentication (3.3.4, 3.3.7, 3.3.8) | Not applicable: no legal or financial submissions, no multi-step forms, no sign-in                                                                                                                                         | —                                                                                               | —                                                      |
| Name, role, value (4.1.2)                                               | Native elements and Radix primitives; tabs, dialog and toggle buttons expose their state                                                                                                                                   | axe, Testing Library role queries throughout                                                    | Screen-reader pass pending                             |
| Status messages (4.1.3)                                                 | Results, loading, retrying, offline, errors and favorites are announced through live regions                                                                                                                               | Integration tests on `role="status"`, `role="alert"` and `aria-live`                            | Screen-reader pass pending                             |

The automated checks prove the markup, focus and announcements are right. Only a person with a
screen reader (NVDA and VoiceOver) can confirm how they are spoken, and that pass is still pending.

Manual checks done: a visual review of every page with live data at 1440, 390 and 320 px.
Keyboard-only use is covered by the automated Playwright journey rather than a separate manual
pass, and no screen-reader session was run; the screen-reader behaviour above is checked through
roles, names and live regions in the automated tests.

Known limitations: forced-colors (Windows High Contrast) styling has been written but not checked
on Windows; the opening crawl's 3D tilt is purely visual, and its full text is always available to
screen readers.

## Security

| Control                                                                                                               | Where                                                     | Tested by                                                     |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| Every API response validated with zod; a mismatch is an error, not a broken page                                      | `domain/schemas.js`, `api/httpSwapiClient.js`             | `httpSwapiClient.test.js`, `schemas.test.js`                  |
| Requests only to `https://swapi.info/api/<kind>/<numeric id>` (allowlist); anything else is refused without a request | `api/httpSwapiClient.js`                                  | `httpSwapiClient.test.js`                                     |
| Route params validated before any fetch                                                                               | `pages/isValidId.js`, `pages/ResourceDetailPage.jsx`      | `errors.test.jsx`                                             |
| No cookies or referrer sent (`credentials: "omit"`, `referrerPolicy: "no-referrer"`)                                  | `api/httpSwapiClient.js`                                  | unit test + `security.spec.js`                                |
| HTTPS-only API base URL                                                                                               | `api/httpSwapiClient.js`                                  | unit test                                                     |
| No `dangerouslySetInnerHTML`; external links `rel="noopener noreferrer"`                                              | lint rules `react/no-danger`, `react/jsx-no-target-blank` | `npm run lint` in CI                                          |
| Content-Security-Policy `<meta>` in the production build                                                              | `vite.config.js`                                          | `security.spec.js` (no CSP violations through a full journey) |
| Stored favorites validated on load (corrupt or tampered storage falls back to empty)                                  | `favorites/favoritesStore.js`                             | `favoritesStore.test.js`                                      |
| Dependency audit (`npm audit --audit-level=high`), lockfile + `npm ci`, Dependabot                                    | CI, `.github/dependabot.yml`                              | CI                                                            |

The CSP is `default-src 'self'; connect-src 'self' https://swapi.info; img-src 'self' data:;
font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'self';
form-action 'self'; object-src 'none'`. Scripts stay strict: no inline script, no `eval`.

**Known limit: `style-src 'unsafe-inline'`.** The UI library needs it: when the character sheet
opens, Radix's scroll lock (`react-remove-scroll`) adds a `<style>` element to the page, and
without `'unsafe-inline'` the browser blocks it (checked by building without it: the CSP test then
reports a `style-src-elem` violation). The risk is limited to injected CSS, not script. Removing it
would take either a per-response nonce passed to that library (`get-nonce`), which needs a server
to generate the nonce and is not possible on plain static hosting, or a dialog whose scroll lock
doesn't inject styles.

A `<meta>` CSP can't set `frame-ancestors`, and HSTS is a response header, so those belong on the
host. For Azure Static Web Apps they are in `public/staticwebapp.config.json` (the build copies it
into `dist/`): `frame-ancestors 'none'` (no framing, against clickjacking), HSTS, `nosniff`,
`no-referrer`, `Cross-Origin-Opener-Policy: same-origin` (no other window can reach this one) and a
`Permissions-Policy` that turns off every powerful feature the app doesn't use (camera,
microphone, geolocation, payment, USB, serial, Bluetooth, sensors, screen capture and more), plus
the fallback that serves `index.html` for deep links such as `/films/1` (but not for missing files
under `/assets/`). `test/config.test.js` checks it. Another host needs the same headers and
fallback.

## Supported browsers

The policy is the last two versions of each major browser, with these minimums (package.json
`browserslist`, and the same list as `build.target` in `vite.config.js`). The floor is set by
Tailwind CSS 4, which relies on cascade layers, `@property` and `color-mix()`.

| Browser               | Minimum | How it is tested                                                     |
| --------------------- | ------- | -------------------------------------------------------------------- |
| Chrome                | 111     | Playwright Chromium: desktop, tablet (iPad size) and phone (Pixel 7) |
| Edge                  | 111     | Same engine as Chrome (Chromium); not run separately                 |
| Firefox               | 128     | Playwright Firefox, desktop                                          |
| Safari (macOS)        | 16.4    | Playwright WebKit, desktop                                           |
| Safari (iPhone, iPad) | 16.4    | Playwright WebKit with iPhone 14 emulation                           |

Every mocked end-to-end test runs on all six of those projects in CI. Playwright's WebKit
approximates Safari (same engine, not Apple's build), and no real iPhone or Mac was tested.
Requests use no `AbortSignal.any()` or `AbortSignal.timeout()` (Safari 17.4+), so timeouts and
cancellation work on Safari 16.4; a unit test runs the client with both removed.

## Responsive and reactive design

**Responsive.** Tailwind's breakpoint prefixes compile to plain `min-width` media queries:
`sm:` = `@media (width >= 40rem)` (640 px), `md:` = 768 px, `lg:` = 1024 px. The layout is
mobile-first: the base classes are the phone layout and each prefix adds to it from that width up.

| Width    | Header                      | Films list                                       | Film page                                                    | Character sheet     | Related lists |
| -------- | --------------------------- | ------------------------------------------------ | ------------------------------------------------------------ | ------------------- | ------------- |
| 320–639  | brand, nav wrapped below it | one column of cards; search fields stacked       | facts in one column, numeral hidden, tabs wrap onto new rows | full screen width   | one column    |
| 640–767  | brand and nav on one row    | one column of cards; search fields in 2 columns  | facts in two columns, large serif episode numeral            | 448 px panel, right | two columns   |
| 768–1023 | brand and nav on one row    | two columns of cards; search fields in 2 columns | as above                                                     | 448 px panel, right | two columns   |
| ≥ 1024   | brand and nav on one row    | two columns of cards; search fields in one row   | as above                                                     | 448 px panel, right | three columns |

Two media queries are written by hand in `src/index.css`: `prefers-reduced-motion: reduce` (stops
all animation; the crawl becomes static text) and `forced-colors: active` (system colors for the
focus ring and crawl).

**Reactive.** Every user action updates everything that depends on it at once, without a reload:
starring updates the star, the header count and a polite screen-reader announcement; a search
updates the result count, the list and the URL together, and Back/Forward restore earlier
searches; tabs swap their panel in place; Try again replaces an error with data; the crawl button
pauses and resumes. Resizing the window or rotating a device reflows the layout and keeps what the
user was doing (open sheet, filters, favorites, scroll position).

Where each behavior is tested:

- **Breakpoints** (`e2e/specs/breakpoints.spec.js`): at 320, 390, 768, 1024 and 1440 px, measured
  from the real DOM (computed `grid-template-columns` and element boxes): film grid columns,
  header arrangement, search fields stacked or in a row, facts columns, numeral shown or hidden,
  every tab fully on screen and above its panel, the sheet's width and position, related-list
  columns, and no horizontal scrolling on any page.
- **Live resize and rotation** (`e2e/specs/resize.spec.js`): a desktop window resized 1440 → 390 →
  1440 with the sheet open, and with a search, a favorite and a scroll target; on the phone and
  tablet projects, portrait → landscape → portrait. Each step checks the new layout, that state is
  kept, and that the page never reloaded.
- **Live updates** (`e2e/specs/reactive.spec.js`, and in jsdom `test/integration/reactive.test.jsx`):
  the behaviors listed above, each asserting that the page was not reloaded.
- **Devices:** the whole mocked Playwright suite runs on desktop Chrome, a tablet (iPad gen 7,
  810 × 1080) and a phone (Pixel 7, 412 × 839).
- **Reflow, zoom and text spacing** (`e2e/specs/responsive.spec.js`): 320 px, 200 % zoom, WCAG text
  spacing, 24 × 24 px targets, reduced motion.

jsdom (Vitest) has no layout engine, so it proves state → re-render; layout is proven only in the
browser.

## Observability

Telemetry goes through a small `Telemetry` contract (`trackPageView`, `trackEvent`,
`trackException`, `trackMetric`) provided through context, so no component depends on a vendor
SDK:

- **Page views** on every route change; **exceptions** from failed API requests (URL and error
  kind) and from the error boundary; **events** for favorites and searches (flags only, never the
  search text); **Core Web Vitals** (LCP, INP, CLS) as metrics.
- **Development:** logged to the console (`[telemetry] …`). **Production:** silent unless
  configured.
- **Azure Application Insights:** set `VITE_APPINSIGHTS_CONNECTION_STRING` (e.g. in an untracked
  `.env.local` or the build pipeline's secrets). The SDK is then loaded on demand as a separate
  chunk, and the CSP allows its ingestion endpoint. Nothing personal is ever sent.

The same contract could be implemented for Google Analytics or a Splunk HTTP Event Collector
without touching the app.

## Performance

Lighthouse, mobile profile with simulated throttling, median of three runs of the production build
(`vite preview`) against the live API:

| Page         | Performance | Layout shift (CLS) | Largest paint (LCP) | Accessibility, best practices, SEO |
| ------------ | ----------- | ------------------ | ------------------- | ---------------------------------- |
| `/`          | 100         | 0                  | 0.9 s               | 100                                |
| `/films/1`   | 87          | 0.084              | 3.7 s               | 100                                |
| `/people/1`  | 88          | 0.084              | 3.7 s               | 100                                |
| `/favorites` | 100         | 0                  | 0.9 s               | 100                                |

Before the font fix the same runs gave 87, 73, 74 and 88, with CLS 0.24 to 0.33: the heading and
body fonts arrived after the first render and rewrapped the text on phones. The build now preloads
them and uses `font-display: optional` (`stableFonts` in `vite.config.js`; `e2e/specs/load.spec.js`
fails on a shift), and `index.html` preconnects to the API. On a deep link to a detail page the
content still waits for the script and then the API request, which is what the remaining LCP is;
the small CLS there is the footer moving down as the data arrives (under 0.1 counts as good). CI
numbers vary with the live API's latency from the runner.

## CI/CD

- **GitHub Actions** (`.github/workflows/ci.yml`, the running CI): install with `npm ci`, lint,
  formatting check, `npm audit`, unit/UI/integration tests with coverage, build, Playwright
  (mocked API: Chromium desktop, tablet and phone, Firefox, WebKit and mobile Safari), the
  Lighthouse accessibility gate, then the live-API smoke tests (non-blocking). Reports are uploaded as artifacts.
- **Azure DevOps** (`azure-pipelines.yml`): the same steps, publishing JUnit test results,
  Cobertura coverage, the Playwright report and `dist/` as pipeline artifacts. It was validated
  against the Azure Pipelines YAML schema but has not been run, because there is no Azure DevOps
  project connected to this repository.

## How this was built

1. **Design first:** requirements from the brief; three approaches compared (shadcn/ui + Tailwind,
   React-Bootstrap, MUI) and the trade-offs recorded (data fetching strategy, caching, how to show
   a bio, theme).
2. **Implementation plan:** architecture, SOLID structure, test strategy, accessibility and
   security requirements, and the tasks in order, all specified before any code.
3. **Test-driven, task by task:** most behaviour started as a failing test, then the code to pass
   it, then a commit (some tests, such as parts of the layout matrix, were added after the code); real-browser checks with screenshots at desktop and mobile
   widths after the UI was in place.
4. **CI enforces it:** lint, dependency audit, unit/UI/integration tests, the build, Playwright
   (including the accessibility specs) and the Lighthouse accessibility gate run on every push.

The app was built with AI-assisted development, as the brief encouraged, working from the
architecture, SOLID structure and test strategy specified up front.

## What I'd do next

- Performance: prefetch a film and its characters on hover, and split the bundle (see Performance
  for what remains on the detail pages).
- A screen-reader pass with NVDA and VoiceOver.
- Visual regression snapshots in CI.

## License

MIT. Star Wars data from [swapi.info](https://swapi.info); Star Wars is a trademark of Lucasfilm
Ltd. This is a non-commercial demo.
