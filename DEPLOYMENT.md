# Deploy Cloud Lab and the owner-only editor

Repository: **bharath0757/My_Portfolio**. Production branch: **main**.

The public portfolio is static and lightning-fast. The online editor supports owner authentication via GitHub App OAuth (authorizing only Bharath's immutable GitHub user ID **223510646**).

The application is **deployment-ready across all platforms**:
- **Local laptop / workstation**: zero config, instant disk save & live rebuild (`npm run dev`)
- **Vercel**: serverless function integration via `api/editor.js`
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

- Accessible at: **http://127.0.0.1:4173/**
- Editor Studio: **http://127.0.0.1:4173/editor/**
- Automatically saves content to `content/portfolio.json` and updates `public/assets/`
- Higher local limits: 12 MB certificates, 8 MB photos
- No GitHub App or OAuth credentials required for local disk editing!

---

### Option B: Vercel Deployment

1. Import this repository in Vercel with framework **Other**, Node.js **24.x**, and root directory.
2. `vercel.json` automatically configures installation, tests, builds, checks, output directory, and serverless editor function routing.
3. Keep Git integration enabled so editor commits trigger automated rebuilds.
4. Set the four production environment variables listed below in **Vercel > Project Settings > Environment Variables**.

---

### Option C: Docker & Docker Compose

Cloud Lab includes a production-ready multi-platform `Dockerfile` and `compose.yaml`.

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
2. **Railway / Render**: Connect repository; set build/start to `npm start` or use the Dockerfile.
3. Configure the 4 environment variables below in your cloud provider's dashboard.

---

### Option E: Google Firebase Hosting

Cloud Lab includes native [firebase.json](firebase.json) and [.firebaserc](.firebaserc) configurations.

#### One-command deploy:
```bash
npm run deploy:firebase
```

Or using the Firebase CLI directly:
```bash
npm run build
firebase deploy --only hosting
```

* **Live URL**: `https://bharathgurram-portfolio.web.app` (Alternative: `https://bharathgurram-portfolio.firebaseapp.com`)
* Serves static assets, routing, custom headers, and cache control directly from Google's global CDN.

---

## GitHub App Setup (Required only for Hosted/Cloud Online Studio)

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

## 3. Set production environment variables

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

## 4. Upload and publish

1. Open `/editor/` on the production portfolio and choose **Continue with GitHub**.
2. Sign in as **bharath0757**. All other accounts are rejected.
3. Under **Achievements** or **Training**, add/edit an entry and choose **Upload certificate**. PDF, JPEG, PNG, or WebP; **3 MB per online file**. Project photos use the same online limit, with at most 12 per project.
4. Review previews and descriptions. Select **Save & publish**.
5. The editor commits the content and referenced uploads together. Vercel builds that commit. Public pages update after deployment succeeds; a successful save does not itself confirm deployment.
6. Use **Sign out** when finished. This revokes the session's GitHub token and clears its cookie.

Certificates/photos become public assets after publishing. Editor access stays private. Detaching a file removes its display link but retains the original file and repository history.

Uploads are staged as GitHub blobs until Save. They are not written to temporary function storage. A matching browser draft can be restored after reloading. If source content changed elsewhere, Save returns a conflict. Export your edits, reload, import, and save; reselect unpublished files if needed.

For larger files, compress them, supply an existing HTTPS URL, or use the local editor (12 MB certificates, 8 MB photos), then commit files and content together.

## Verify after setup

- Signed-out `/editor/` shows a login page, with no editable forms.
- Anonymous upload/save requests return 401.
- The owner can log in, upload a test file, save, and see a GitHub commit.
- Vercel builds that commit and the public certificate link opens.
- Sign-out prevents further access. A different GitHub account receives 403.

Automated tests mock GitHub responses. Real OAuth, deployment routing, and browser behavior must be checked after configuration.

Other static hosts (e.g. GitHub Pages, Netlify static) can serve the public build, while dynamic hosting (Vercel, Docker, Google Cloud Run, Railway, etc.) runs the full authenticated online owner studio with `npm start` and environment variables. Without configuration, `npm start` serves the public build securely with editing disabled; `npm run dev` starts the trusted loopback editor for local laptop development.

## Official references

- [GitHub App user authorization and PKCE](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [GitHub Git database APIs](https://docs.github.com/en/rest/git)
- [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js)
- [Vercel request size limit](https://vercel.com/docs/errors/function_payload_too_large)
