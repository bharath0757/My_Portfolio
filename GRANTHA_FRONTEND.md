# Continuous Engineering Grantha

The public portfolio uses one persistent Three.js book. The closed cover, inside cover, resting pages and curved leaf share a scene and renderer. Opening and navigation never scroll the document. The compact public identity remains **GB Profile**.

## Content and routes

`content/portfolio.json` remains the only portfolio database. The existing static templates generate the complete HTML, including original images, diagrams, credentials and case-study evidence. `grantha-book.js` derives reading blocks from that HTML and a searchable directory from the same generated `content.json`.

All nine chapters have bounded pages. The measured layout in `grantha-layout.mjs` provides the same text wrapping, image positions and margins to accessible HTML and page textures. Body text stays at 16px. Original images and diagrams have dedicated leaves and an enlarge control. Diagram enlargement retains the original component relationships and keyboard-operated details.

Project selection opens a sequence inside the same book. The existing `/projects/<slug>/` URLs remain valid; direct visits open that project immediately. `folio` identifies a content anchor. Browser history records completed navigation. Directory category, search and position survive a project visit.

Quick Reader is an explicit scrolling alternative (`reader=1`). Original static content remains available without JavaScript. Local editor drafts continue to use the existing preview path and content validation.

## Interaction and rendering

- Raycasting identifies the cover and outer page edges. Links, text and controls do not initiate dragging.
- Pointer movement starts after 8px. Releasing beyond 40%, or with a directional flick, completes the turn; a short drag returns from its current pose.
- Previous/Next, keyboard arrows, chapter selection and desktop cloth bookmarks operate the same book.
- One pending navigation is retained during rapid input. A direct chapter selection supersedes it. Cancellation guards prevent an old animation from committing over a new destination.
- An isolated OffscreenCanvas worker renders where supported. The main-thread renderer and paginated HTML are successive fallbacks.
- The renderer stops when idle. Page geometry is reused, page textures are bounded to ten entries and adjacent destinations are prepared ahead of interaction. CPU-backed 2D canvases avoid repeated GPU-context/readback stalls when preparing texture content.
- Resolution is bounded by DPR 2 and a pixel budget. Decorative shadow work is minimized before reducing page clarity. Slow frame timing reduces scenery between transitions; reduced motion uses immediate navigation.
- Phones display one native-sized leaf. Resizing preserves the current content anchor and cancels an in-flight gesture safely.

## Local verification

Run `npm run verify` for the existing tests, production build, local links and route checks. Run `npm run dev` for the local portfolio and content editor. Existing security tests are unchanged. Added pagination tests cover long prose, heading placement, original image links, narrow layouts and drag thresholds.

Browser release checks cover manual cover opening/closing, partial and reverse turns, project returns, search recovery, history, interruptions, resize, reduced motion, worker/WebGL fallback, Quick Reader, original diagrams, accessible controls and responsive screenshots. Performance results belong to the release evidence; they are measurements on the test laptop, not a promise for every device.

## Boundaries and tradeoffs

A perspective camera frames the closed cover and its full hinge movement. Its distance at rest maps each world unit on the reading plane to one CSS pixel, keeping selectable HTML registered with the leaves. The procedural pavilion uses instanced stone bays, lattice, courtyard paving, rocky hills and baked column shadows. Closed-cover pointer movement shifts the scenery slightly. The Contents dialog, corner cues and touch controls operate the same book state.

The frontend does not change APIs, authentication, validation, editor persistence, content schemas, hosting settings, workflows, dependencies, original evidence or project templates. Publishing still uses the existing authorized Firebase process.
