# Engineering Grantha frontend

The portfolio uses an isolated Three.js presentation module with accessible HTML chapters. The entrance and `/portfolio/` both expose the manuscript. Existing project routes and the local editor remain available.

## Content and maintenance

`content/portfolio.json` remains the only portfolio content source. Featured spreads, the complete collection, cloud/AI chapters, learning records and achievements are generated from it. The release integrates the latest main branch (`c4edfb12b69ab64799a1a57a64fd7706ac27bf58`), including 21 projects, seven featured projects, updated career documents and 18 achievement entries. These counts are not hardcoded in the interface.

Original project images, certificates and technical case-study renderers are preserved. Generated leather, paper and stone textures decorate the book and environment only. They never represent software screenshots, credentials or technical evidence. Fonts include their SIL licenses; the build includes the Three.js license.

## Local development and publishing

Use Node.js 22 or newer (CI uses Node.js 24):

```text
npm ci --ignore-scripts
npm run dev
npm run verify
```

The default local preview is `http://127.0.0.1:4173/`; the existing editor is at `/editor/`. The existing Firebase production configuration is unchanged. With an authorized Firebase CLI account, `npm run deploy:firebase` builds and publishes only Hosting. Run verification before publishing. GitHub pushes run CI but do not automatically deploy to Firebase.

## Presentation modules

- `src/grantha-template.mjs`: chapters and real-content integration.
- `src/grantha.css`: shared heritage tokens, responsive spreads and reader mode.
- `src/grantha.js`: navigation, history, keyboard, gestures and original-document previews.
- `src/grantha-scene.js`: pavilion geometry, physical cover, camera and curved page rendering.
- `src/grantha-page.mjs`: spine-anchored page geometry and safe chapter links.
- `src/grantha-materials.js`: bounded decorative image loading with procedural fallback.
- `src/grantha-boot.js`: progressive enhancement with a complete-HTML failure fallback.

The existing static build copies these modules and minifies the pinned local Three.js dependency. No frontend framework, backend migration or external runtime CDN is introduced.

## Verification and boundaries

The integration retains the latest server, API, security, editor, schemas, content, original media, Firebase/Vercel settings and CI workflow. The deployment test's old entrance-only assertions now verify the manuscript and both career-document links; its security and route checks remain. The architecture/filter unit harness stubs the independent manuscript initializer while preserving every interaction assertion.

Release verification covers tests, production build, local links, route responses, ARIA targets, production editor isolation, 34 browser scenarios and automated accessibility checks. Browser scenarios include six viewport widths, keyboard/touch navigation, WebGL/module failure, reduced motion, original documents and a browser-only editor draft. No test content is saved to the repository.

The pavilion is a stylized real-time interpretation of the approved storyboard, not a photorealistic historical reconstruction. Curved transition leaves carry chapter titles and ornament; full articles remain accessible HTML. Long chapters scroll instead of fixed-height pagination. Mobile uses simpler rendering. Quick Reader and complete HTML remain available when WebGL fails. No full WCAG certification, real-device battery, Safari/Firefox or screen-reader testing is claimed.

Firebase Hosting remains static: it does not expose the local editor or add hosted authentication. The optional authenticated server architecture remains intact for hosts that already support it.

Figma's Starter-plan tool quota prevented the last scene-fill refresh and final visual check. This does not affect the deployed frontend.
