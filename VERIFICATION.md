# Cloud Lab enhancement verification

## Cloud Lab entrance update — 29 October 2026

- Added a standalone SVG/CSS landing page at `/` and moved the original portfolio render to `/portfolio/`. All 21 projects, original content data, résumé/CV files, certificates, and project URLs are preserved.
- Updated portfolio section links, project return links, canonical metadata, and editor draft previews. Known old root section bookmarks and draft-preview URLs forward to the portfolio through the landing script.
- Added keyboard/tap/hover network details, a persistent motion preference, device reduced-motion support, hidden-page animation pause, and a 500 ms entry transition with timer-based navigation. Native skip/entry links still work without JavaScript.
- `npm run verify` passed: 62 tests, a 25-page production build, and checks of 658 local links/assets, all static routes through the request handler, ARIA targets, document downloads, and production editor isolation.
- `git diff --check` passed. No runtime dependencies were added. There is no configured lint or TypeScript command in this JavaScript project.
- `node scripts/measure-payload.mjs` measured 30,329 bytes of initial landing HTML/CSS/JavaScript across three resources; estimated gzip total is 8,744 bytes. This excludes favicon and downloads and is not a measured browser transfer or Lighthouse score.
- Responsive CSS covers desktop, tablet, narrow mobile, and short landscape viewports. Browser visual/console/touch inspection remains unverified: the in-app browser could not reach loopback, shell HTTP access returned `EACCES`, and native Chrome automation was blocked by its user-input guard. Automated interaction tests execute the actual script against DOM fixtures, not a browser engine.
- Deployment was intentionally left to the owner. Hosting configuration is unchanged. Run `npm run verify` before publishing; `npm run dev` rebuilds the output with the local editor for preview.

The older audit below is retained as historical evidence for the original portfolio; its page/project counts and publication status do not describe this update.

Reviewed **21 October 2026**. Changes are local in `D:\Portfolio\cloud-lab`; this task did not publish or push a deployment.

## Implemented

- Preserved the headline, profile, project slugs, five featured selections, 19-project collection, Resume/CV, certificate and photo upload flows, and owner authentication implementation.
- Replaced the orbiting hero sculpture and cursor tracking with a CSS/SVG source → container → cloud illustration. The sky is static; the flow and section reveals respect the motion preference and device reduced-motion setting.
- Added consistent project image ratios, image scaling for fine pointers, keyboard focus treatment, and source/demo/case-study labels. No actual project screenshots were present in the local content. Existing illustrations remain labeled; owner uploads still replace them.
- Put the full collection behind a native disclosure, with applications, learning exercises, and incomplete/documented experiments grouped separately. Search and engineering-area filters combine across groups. Empty groups disappear when filtering.
- Added six structured case studies: CrimeLensAI, FloodGuard AI, SwasthyaSetu AI, Quizora, GB Cinemas, and ForgeIQ. Personal ownership is explicit where documented and qualified elsewhere.
- Added four interactive architecture maps, with keyboard selection, focus movement, connection highlighting, and a text connection list. Without JavaScript, every component explanation stays readable.
- Added a deployment lab based on the actual CrimeLensAI Compose and CI source. Implemented configuration is distinguished from an executed deployment. Secret values are not reproduced.
- Added owner-studio fields for case studies, public evidence links, diagram notes, and collection grouping. Existing content schema version and old content without these optional fields remain supported.

## Checks

| Check | Evidence | Result |
| --- | --- | --- |
| Original baseline | Existing 43 tests, build, 570 local links/assets | Passed before editing |
| Current tests | `npm test`: 52 tests, including original editor/upload/auth tests | Passed |
| Build | `npm run build`: 22 static pages, 19 projects | Passed |
| Static and request-handler audit | `npm run check`: 630 local links/assets, 22 routes, duplicate IDs, ARIA references, PDF GET/HEAD responses, unknown-route 404, unconfigured production editor isolation | Passed in process; no network socket required |
| Interaction execution | Node VM tests execute the actual client event handlers against DOM fixtures | Arrow-key wrapping, panel visibility/focus, connection highlighting, combined filters/search, no-results recovery, and reduced motion passed |
| Public source links | GitHub API metadata retrieval for all 18 retained public source repositories | All resolved as public, non-archived repositories |
| Case-study references | Retrieved linked README, Compose, implementation, test, and CI files through GitHub | Referenced files resolved; execution outcomes are not inferred |
| Live demo | Quizora homepage opened and rendered in the available browser | Homepage confirmed; account and study workflows not tested |
| Other live destinations | Browser session became unavailable during follow-up; text-retrieval tool could not access these demo pages | Not verified; existing URLs preserved |
| Secrets | Reviewed new public content and changes; only configuration names and operating instructions included | No credentials or tokens added |

Tests using DOM fixtures verify event behavior, not browser layout or assistive-technology output.

## Payload comparison

Baseline: local Git commit `0245d41`, rendered with its original content/templates. Current: generated homepage after these changes. Values are bytes, measured with Node file reads and `zlib.gzipSync`, following only static initial JavaScript imports. No browser cache or compression assumptions are used in the raw column. Compressed values are estimates, not measured server transfers.

| Initial resource group | Before: raw | After: raw | Before: gzip estimate | After: gzip estimate |
| --- | ---: | ---: | ---: | ---: |
| HTML | 113,974 | 118,549 | 17,595 | 19,600 |
| JavaScript | 47,590 | 11,309 | 15,556 | 4,249 |
| CSS | 67,473 | 72,492 | 17,594 | 19,083 |
| Total | 229,037 | 202,350 | 50,745 | 42,932 |

Initial JavaScript is approximately **76% smaller raw / 73% smaller compressed**. The total estimated compressed HTML/CSS/JS payload is approximately **15% smaller**. The dependency graph has 12 initial requests instead of 13. Draft-only rendering and validation modules load when previewing an editor draft.

Lazy images, document downloads, social metadata images, and editor-preview imports are excluded from both measurements. Run `node scripts/measure-payload.mjs` after building to reproduce the current figures.

## Contrast checks

Calculated WCAG relative-luminance ratios for the main color tokens:

| Foreground / background | Ratio |
| --- | ---: |
| Light body / page | 14.44:1 |
| Light secondary / soft surface | 5.05:1 |
| Light accent / white button | 5.17:1 |
| Dark body / page | 16.78:1 |
| Dark secondary / soft surface | 7.19:1 |
| Dark accent / panel | 9.07:1 |

These pairs exceed 4.5:1. This token calculation is not a full rendered contrast audit of every illustration, state, gradient, and component.

## Verification still required

The local preview could not be reached from the available browser. Local HTTP requests were denied by the execution environment (`EACCES`), and browser navigation to loopback timed out. The preview-panel handoff was also unavailable. No desktop/mobile screenshot, browser console audit, actual touch test, browser keyboard walkthrough, or Lighthouse/Core Web Vitals timing result is claimed.

Responsive CSS has desktop, tablet, mobile, and reduced-motion treatments. Before launch, visually check 1440×900, 768×1024, 390×844, and 320×740, plus 200% zoom. Verify the collection disclosure, search/category combinations, empty states, navigation, source/demo links, downloads, case-study anchors, architecture arrow keys, both themes, reduced motion, and owner uploads/preview/save.

Docker CLI is installed, but its engine endpoint was unavailable. No container was built or started here. The deployment lab therefore documents the **committed container configuration and CI workflow**, not a verified real container deployment. A successful container run remains an unmet execution check. Reproduce the CrimeLensAI stack in its own checkout with configured local environment values; inspect service health and exercise evidence intake through graph/audit output. Do not infer backend readiness from the frontend URL alone.

Production OAuth and hosted editor routing were not exercised. Existing authorization tests pass, and an unconfigured production editor remains closed. Deployment, production account flows, real dependency readiness, and rollback/monitoring still require checks in the configured hosting environment.
