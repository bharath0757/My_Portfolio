# Bharath Gurram — Cloud Lab

An animated **CLOUD LAB** landing page opens the portfolio at `/`. The full portfolio remains available at `/portfolio/`, with **21 projects**, including TrialBridge, Eventura AI, and Quizora, Resume/CV downloads, recruiter quick view, filters, certificates, galleries, themes, and motion controls.

## Routes and presentation

- `/`: dark CLOUD LAB landing page, built with CSS and SVG; no new runtime dependencies.
- `/portfolio/`: the existing full portfolio, including its content and interactions.
- `/projects/<slug>/`: existing project case studies.
- `/editor/`: local content studio while `npm run dev` is running.

The landing page respects reduced-motion preferences and links into the full portfolio. The new landing and route changes are prepared for local review; publishing is a separate owner action.

## Current deployment

The configured public host is **Firebase Hosting** at **https://bharathgurram-portfolio.web.app/**. Firebase serves static files and does not run the online studio. Use the local studio to edit, then verify and publish when ready. A GitHub push runs verification but does not automatically publish to Firebase.

Read **[DEPLOYMENT.md](DEPLOYMENT.md)** for detailed guides across all platforms:
- **Local laptop / workstation**: `npm run dev` (instant disk save & rebuild)
- **Google Firebase Hosting**: `npm run deploy:firebase` or `firebase deploy --only hosting`
- **Vercel**: optional serverless hosting; automatic deployments are intentionally disabled by `ignoreCommand` in `vercel.json`
- **Docker / Docker Compose**: `docker compose up -d --build` (runs on `PORT=8080`)
- **Cloud Containers**: Google Cloud Run, AWS App Runner / ECS, Railway, Render, Fly.io via container image

Use Node.js **24.x** from the repository root. Run `npm run verify` before publishing to create and check a fresh production build. Do not commit secrets; see `.env.example`.

## Content studio

Open **http://127.0.0.1:4173/editor/** while `npm run dev` is running. The local studio supports:

- **Your details:** role, availability, recruiter skills, contact links, Resume/CV paths, and published site URL.
- **Projects:** descriptions, contributions, grouped technology stacks, live/source links, featured status, Cloud/AI/Full Stack/Frontend categories, and photos.
- **Achievements / Training:** add entries; upload, replace, or detach certificate files. Original certificate uploads are left for you.
- **Toolkit / Journey:** skills, learning, education, and internship details.

Local uploads support PDF certificates up to **12 MB** and JPEG/PNG/WebP photos up to **8 MB**, with up to 12 gallery photos per project. **Save & rebuild** changes local files and the preview. Commit the content and referenced uploads together, push, then run `npm run deploy:firebase` with an authorized Firebase CLI account.

An optional authenticated online studio is implemented for configured Node.js or Vercel hosting. It pins access to GitHub user ID **223510646**, supports online uploads up to **3 MB per file**, commits edits to GitHub, and requires its own deployment integration. It is not enabled on the current Firebase site. See [DEPLOYMENT.md](DEPLOYMENT.md) for setup and limitations.

Uploaded files become public portfolio assets after publishing. Editor access remains private. Detached files remain in the repository and history.

## Run locally

Node.js 22 or newer; CI uses Node.js 24. No npm runtime dependencies.

```powershell
cd "D:\Portfolio\cloud-lab"
npm run dev
```

Open **http://127.0.0.1:4173/** for the landing page, **http://127.0.0.1:4173/portfolio/** for the full portfolio, or **http://127.0.0.1:4173/editor/** for local editing. The local server listens only on your computer. **Save & rebuild** updates `content/portfolio.json` and the generated site. Local limits are 12 MB per certificate and 8 MB per photo. Commit content and `public/assets/` files together.

The local editor is for your trusted computer. `npm start` serves the public build with local writes disabled; the optional hosted editor requires its environment configuration.

## Verify

```powershell
npm ci --ignore-scripts
npm run verify
```

Automated tests cover content/rendering, filters, file persistence, owner authorization, OAuth state/PKCE, encrypted sessions, CSRF, signed uploads, conflicts, atomic commits, and token revocation. Build and check output report the current page and route counts. Production output excludes the local editor page; local development adds it explicitly.

The checker validates local links, anchors, social-image paths, and generated JavaScript syntax. The request-handler audit also checks static routes, ARIA references, Resume/CV responses, and editor isolation. Real OAuth requires separate verification if the optional hosted studio is configured. See **[VERIFICATION.md](VERIFICATION.md)** for recorded evidence and limits.

## Source

| Path | Purpose |
| --- | --- |
| `content/portfolio.json` | Editable portfolio data |
| `public/assets/` | Resume, CV, social preview, and media |
| `src/` | Templates, styles, site interactions, editor client |
| `api/editor.js` | Vercel login and owner editor routes |
| `server/` | Session security and GitHub persistence |
| `scripts/` | Build, local server, uploads, and checks |
| `tests/` | Automated checks |
| `.github/workflows/check.yml` | GitHub CI |
| `DEPLOYMENT.md` | Production setup |

The build replaces only `dist/`. Keep original files outside it. Generated output, credentials, logs, and local provider state are ignored by Git.

Six engineering case studies add problem statements, attribution, implementation decisions, testing evidence, deployment notes, and limitations. Four architecture maps support pointer, touch, and arrow-key selection; their connections are also readable without JavaScript. The full project collection opens from a native disclosure and groups applications, exercises, and incomplete work. Case-study text and collection grouping are editable in the owner studio. Project uploads continue to supply real covers and gallery images; existing illustrations are labeled.

The deployment lab describes CrimeLensAI’s committed container configuration and CI workflow. It does not assert an executed cloud rollout.

Run `node scripts/measure-payload.mjs` after a build to measure the initial HTML/CSS/JavaScript dependency graph and gzip estimates. Draft rendering modules load only when previewing editor changes.

Motion respects reduced-motion settings and the pause button. Content remains readable without animation or JavaScript. Project artwork is labeled as illustration; real photos replace it after upload. Set **Published site URL** to the final HTTPS address for absolute social-image and canonical URLs. No domain is assumed.
