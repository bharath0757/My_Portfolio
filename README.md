# Bharath Gurram — Cloud Lab

Cloud engineering portfolio with **19 projects**, Quizora in selected work, project technology stacks and live/source links, Resume/CV downloads, recruiter quick view, project filters, certificate entries, photo galleries, daylight/night themes, drifting clouds, and motion controls.

## Deploy anywhere

Read **[DEPLOYMENT.md](DEPLOYMENT.md)** for detailed guides across all platforms:
- **Local laptop / workstation**: `npm run dev` (instant disk save & rebuild)
- **Vercel**: zero configuration via `vercel.json`
- **Docker / Docker Compose**: `docker compose up -d --build` (runs on `PORT=8080`)
- **Cloud Containers**: Google Cloud Run, AWS App Runner / ECS, Railway, Render, Fly.io via container image

Import this repository at its root, Node.js **24.x**. The tracked configuration runs tests, builds, and checks before deployment. Do not commit secrets; see `.env.example`.

## Owner-only online studio

Open **/editor/** on the deployed portfolio and continue with GitHub as **bharath0757**. The server pins access to GitHub user ID **223510646**. Other accounts, anonymous requests, invalid sessions, and forged upload/save requests are rejected. Missing environment configuration locks the studio.

- **Your details:** role, availability, recruiter skills, contact links, Resume/CV paths, and published site URL.
- **Projects:** descriptions, contributions, grouped technology stacks, live/source links, featured status, Cloud/AI/Full Stack/Frontend categories, and photos.
- **Achievements / Training:** add entries; upload, replace, or detach certificate files. Original certificate uploads are left for you.
- **Toolkit / Journey:** skills, learning, education, and internship details.

Online uploads support PDF certificates and JPEG/PNG/WebP images up to **3 MB per file**. Up to 12 gallery photos per project. Files are staged until **Save & publish** commits content and referenced uploads together to this repository. The public portfolio updates when the connected Vercel build succeeds. Concurrent content changes produce a conflict instead of being overwritten. **Sign out** revokes the current GitHub token.

Uploaded files become public portfolio assets after publishing. Editor access remains private. Detached files remain in the repository and history.

## Run locally

Node.js 22 or newer; CI uses Node.js 24. No npm runtime dependencies.

```powershell
cd "D:\Portfolio\cloud-lab"
npm run dev
```

Open **http://127.0.0.1:4173/** or **http://127.0.0.1:4173/editor/**. The local server listens only on your computer. **Save & rebuild** updates `content/portfolio.json` and the generated site. Local limits are 12 MB per certificate and 8 MB per photo. Commit content and `public/assets/` files together.

The local editor is for your trusted computer; GitHub login protects the hosted Vercel studio. `npm start` serves the public build with local writes disabled.

## Verify

```powershell
npm ci --ignore-scripts
npm test
npm run build
npm run check
```

42 automated tests cover content/rendering, filters, file persistence, owner authorization, OAuth state/PKCE, encrypted sessions, CSRF, signed uploads, conflicts, atomic commits, and token revocation. The production build creates **22 static pages**. The owner editor is rendered dynamically after login; local development adds its own editor page.

The checker validates local links, anchors, social-image paths, and generated JavaScript syntax. Real OAuth, deployment routing, and browser/mobile visual QA remain to be verified after production configuration.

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

Motion respects reduced-motion settings and the pause button. Content remains readable without animation or JavaScript. Project artwork is labeled as illustration; real photos replace it after upload. Set **Published site URL** to the final HTTPS address for absolute social-image and canonical URLs. No domain is assumed.
