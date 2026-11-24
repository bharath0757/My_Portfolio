# Deploy Cloud Lab and the owner-only editor

Repository: **bharath0757/My_Portfolio**. Production branch: **main**.

The current public deployment is **Firebase Hosting** at **https://bharathgurram-myportfolio.xyz/** (default Firebase URL: **https://bharathgurram-portfolio.web.app/**, alternate: **https://bharathgurram-portfolio.firebaseapp.com/**). Firebase project: `studio-1734394732-687f5`; Hosting site: `bharathgurram-portfolio`.

Firebase serves static files only; no GitHub login or write API runs on this host. Edit using the local studio, then verify and publish when ready. The GitHub workflow verifies changes but does not deploy them. Vercel deployments are intentionally disabled by `"ignoreCommand": "exit 0"` in `vercel.json`.

The new site entry point is the animated CLOUD LAB landing page at `/`; the existing portfolio is preserved at `/portfolio/`. Project case-study URLs remain `/projects/<slug>/`. The landing uses CSS/SVG without additional runtime dependencies and respects reduced-motion preferences. These changes can be reviewed locally before the owner chooses to deploy.

The repository also includes optional dynamic hosting support. Its online editor uses GitHub App OAuth, authorizing only Bharath's immutable GitHub user ID **223510646**. Configuring that studio is separate from the current Firebase deployment.

Available deployment configurations:
- **Local laptop / workstation**: zero config, instant disk save & live rebuild (`npm run dev`)
- **Firebase Hosting**: configured static production site; manual CLI deployment
- **Vercel**: optional serverless function integration via `api/editor.js`; deployments currently disabled
- **Docker / Docker Compose**: self-contained container running Node.js 24 (`Dockerfile`, `compose.yaml`)
- **Cloud Containers**: Google Cloud Run, AWS App Runner / ECS, Railway, Render, Fly.io

---

## Deployment Options

### Option A: Local Laptop / Local Server (Zero Config)

Run directly on your computer:

```powershell
cd "D:\Portfolio\cloud-lab"
npm run dev
```

- Landing page: **http://127.0.0.1:4173/**
- Full portfolio: **http://127.0.0.1:4173/portfolio/**
- Editor Studio: **http://127.0.0.1:4173/editor/**
- **Save & rebuild** writes content to `content/portfolio.json`; uploads update `public/assets/`
- Higher local limits: 12 MB certificates, 8 MB photos
- No GitHub App or OAuth credentials required for local disk editing!

---

### Option B: Optional Vercel Deployment

Vercel is not the current deployment target. The committed `ignoreCommand: "exit 0"` deliberately skips Git-triggered builds. Leave it in place while using Firebase.

If switching to Vercel:

1. Remove the ignore command as part of the explicit hosting change, then import the repository with framework **Other**, Node.js **24.x**, and root directory.
2. The remaining `vercel.json` configures installation, tests, builds, checks, output directory, and serverless editor function routing.
3. Enable Git integration if editor commits should trigger automatic rebuilds.
4. Set the four production environment variables below and configure the GitHub App callback for the Vercel hostname.
5. Update `profile.siteUrl` if Vercel becomes the canonical public site. Test real login, persistence, and deployment before relying on the hosted studio.

---

### Option C: Docker & Docker Compose

Cloud Lab includes a `Dockerfile` and `compose.yaml` for optional container hosting. Validate the container in your target environment before release.

#### Using Docker Compose:
```bash
docker compose up -d --build
```
The portfolio will be live at `http://localhost:8080`.

#### Using standalone Docker:
```bash
docker build -t cloud-lab .
docker run -d -p 8080:8080 \
  -e PORT=8080 \
  -e EDITOR_ORIGIN=https://portfolio.yourdomain.com \
  -e GITHUB_CLIENT_ID=your_client_id \
  -e GITHUB_CLIENT_SECRET=your_client_secret \
  -e EDITOR_SESSION_SECRET=your_session_secret \
  --name cloud-lab-portfolio cloud-lab
```

---

### Option D: Cloud Run / Railway / Fly.io / Render

Because the Docker container and `npm start` now run the unified Node.js server with the hosted editor handler:

1. **Google Cloud Run**:
   ```bash
   gcloud run deploy cloud-lab --source . --port 8080 --allow-unauthenticated
   ```
2. **Railway / Render**: Connect the repository and use the Dockerfile, or build with `npm ci --ignore-scripts && npm test && npm run build && npm run check` and start with `npm start`.
3. Configure the 4 environment variables below in your cloud provider's dashboard.

---

### Option E: Google Firebase Hosting (Current Production)

Cloud Lab includes [firebase.json](firebase.json) and [.firebaserc](.firebaserc) configurations for the project and site listed above. Use an installed Firebase CLI signed in to an account authorized for that project. Run commands from the repository root.

After reviewing local edits, commit `content/portfolio.json`, any referenced `public/assets/` files, and source changes together, then push to `main`. GitHub verification and Firebase publication are separate steps.

#### Verify, then deploy when ready:
```bash
npm run verify
npm run deploy:firebase
```

Or using the Firebase CLI directly:
```bash
npm run verify
firebase deploy --only hosting
```

`npm run verify` runs tests, creates a fresh production build, and validates the output. Deploy only after it passes. The fresh build also removes development-only editor output. Avoid saving in the local studio between verification and upload, since that rebuilds the development output.

After Firebase reports a successful release, verify the landing page at `/`, the full portfolio at `/portfolio/`, a project page, and Resume/CV downloads. Check the content you changed; a successful GitHub push alone is not a Firebase release.

Firebase serves static assets, routing, custom headers, and cache control. It has no editor function rewrite or automatic Git deployment configured in this repository. The public editing guide describes local editing and manual publication.

---

## Optional Hosted Studio: GitHub App Setup

The following instructions apply only to a separately configured Node.js or Vercel host. They do not enable an editor on static Firebase Hosting.

Open <https://github.com/settings/apps/new> while signed in as **bharath0757**.

| Setting | Value |
| --- | --- |
| Name | A unique name, such as `Bharath Cloud Lab Studio` |
| Homepage URL | Your production portfolio address |
| Callback URL | `https://YOUR-PRODUCTION-HOST/auth/callback` |
| Expire user authorization tokens | Enabled |
| Request user authorization during installation | Unchecked; sign in from the studio after installation |
| Device flow | Disabled |
| Webhook | Uncheck Active |
| Repository permissions: Contents | Read and write |
| Repository permissions: Metadata | Read-only (automatic) |
| Other permissions | None |
| Where can this app be installed? | Only on this account |

Create the App, then **Install App → bharath0757 → Only select repositories → My_Portfolio**. No private key or personal access token is needed. On the App settings page, copy the **Client ID** (not App ID) and generate a **Client secret**. Enter the secret directly into Vercel; do not send it in chat or commit it.

## Optional Hosted Studio: Environment Variables

In Vercel → Project Settings → Environment Variables, set these for **Production** only:

| Variable | Value |
| --- | --- |
| `EDITOR_ORIGIN` | Exact HTTPS production origin, such as `https://your-name.vercel.app`; no path or query |
| `GITHUB_CLIENT_ID` | GitHub App Client ID |
| `GITHUB_CLIENT_SECRET` | GitHub App client secret; mark sensitive |
| `EDITOR_SESSION_SECRET` | Random secret of at least 32 characters; mark sensitive |

Generate the session secret locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Redeploy after setting the variables. Do not expose production secrets to untrusted preview deployments. If the production hostname changes, update `EDITOR_ORIGIN` and the GitHub callback URL. Changing the session secret signs out existing sessions.

## Optional Hosted Studio: Upload and Publish

1. Open `/editor/` on the production portfolio and choose **Continue with GitHub**.
2. Sign in as **bharath0757**. All other accounts are rejected.
3. Under **Achievements** or **Training**, add/edit an entry and choose **Upload certificate**. PDF, JPEG, PNG, or WebP; **3 MB per online file**. Project photos use the same online limit, with at most 12 per project.
4. Review previews and descriptions. Select **Save & publish**.
5. The editor commits the content and referenced uploads together. A configured deployment integration must build that commit, or you must deploy it manually. Vercel builds it automatically only if Git integration is enabled and the ignore command has been removed. The Firebase site still requires its CLI deployment. A successful save does not itself confirm deployment.
6. Use **Sign out** when finished. This revokes the session's GitHub token and clears its cookie.

Certificates/photos become public assets after publishing. Editor access stays private. Detaching a file removes its display link but retains the original file and repository history.

Uploads are staged as GitHub blobs until Save. They are not written to temporary function storage. A matching browser draft can be restored after reloading. If source content changed elsewhere, Save returns a conflict. Export your edits, reload, import, and save; reselect unpublished files if needed.

For larger files, compress them, supply an existing HTTPS URL, or use the local editor (12 MB certificates, 8 MB photos), then commit files and content together.

## Optional Hosted Studio: Verify After Setup

- Signed-out `/editor/` shows a login page, with no editable forms.
- Anonymous upload/save requests return 401.
- The owner can log in, upload a test file, save, and see a GitHub commit.
- The configured hosting workflow deploys that commit and the public certificate link opens.
- Sign-out prevents further access. A different GitHub account receives 403.

Automated tests mock GitHub responses. Real OAuth, deployment routing, and browser behavior must be checked after configuration.

Static hosts (including the current Firebase deployment, GitHub Pages, and Netlify static) serve the public build. Configured Node.js/container hosts run the authenticated studio with `npm start`; Vercel uses `api/editor.js` and its rewrites. Without configuration, `npm start` serves the public build with editing disabled. `npm run dev` starts the trusted loopback editor for local development.

## Official references

- [GitHub App user authorization and PKCE](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [GitHub Git database APIs](https://docs.github.com/en/rest/git)
- [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js)
- [Vercel request size limit](https://vercel.com/docs/errors/function_payload_too_large)
