# Production-readiness review

A static page (no build step, no dependencies) that records how this app was made
production ready:

- **Roadmap**: the milestones, each rolled up from the tracker items it covers.
- **Design, security and performance matrices**: each concern against each layer of
  the code, with links to the code that handles it, and the performance targets with
  their sources.
- **Readiness tracker**: every action item found by the reviews, with its status and
  evidence, filterable by milestone, status and area.

## Opening it

Open `docs/readiness/index.html` in a browser, straight from disk. It uses only classic
scripts and no requests to local files, so it works from `file://` as well as from any
static file server. With `npm run dev` running, Vite's dev server also serves it at
<http://localhost:5173/docs/readiness/index.html>. The page has one dark colour scheme.

## How it stays accurate

- `data.js` holds the content: tracker rows, matrix cells, targets and milestones.
  `index.html` renders it.
- Code references open the file on `main` on GitHub, with the cited lines highlighted.
- `test/readiness.test.js` runs with the other Vitest tests (`npm test`, and CI). It
  loads `data.js` and fails if a cited file is missing, if a cited range falls outside
  its file, or if a range no longer contains its anchor text (`ANCHORS` in `data.js`, a
  short snippet from the cited lines). When code moves under a reference, correct the
  range in `data.js`, and the anchor if the code itself changed.
- The same test checks that every tracker item belongs to exactly one roadmap
  milestone and that the page names no unknown item.
- Statuses, CI results and measurements were last checked at commit `7941008`; the
  page states this date, and each status change is made in `data.js`.

## Not part of the app

`docs/` is not an input of the Vite build and is not under `public/`, so `npm run build`
leaves it out of `dist/` and nothing in it is deployed; the readiness test also checks
that the build has no other HTML entry. `docs/` is listed in `.prettierignore` and is
outside the lint paths.
