import { escapeHtml as e, safeUrl } from './content.mjs';
import { renderLanding } from './landing.mjs';

// The entrance intentionally loads only its own small stylesheet and behavior.
// The full portfolio and editor keep their existing independent assets.
export function landingDocument(data) {
  const title = `${data.profile.name} | Cloud Lab — From Idea to Infrastructure`;
  const description = 'Building applications, exploring AI, and turning ideas into cloud-ready systems.';
  const published = safeUrl(data.profile.siteUrl);
  const origin = published ? published.replace(/\/$/, '') + '/' : '';
  const preview = origin ? new URL('assets/social-preview.png', origin).href : './assets/social-preview.png';
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="theme-color" content="#07111F">
<title>${e(title)}</title><meta name="description" content="${e(description)}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Bharath Gurram — Cloud Lab">
<meta property="og:image" content="${e(preview)}"><meta property="og:image:alt" content="Bharath Gurram — Cloud engineering portfolio">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}">
<meta name="twitter:description" content="${e(description)}"><meta name="twitter:image" content="${e(preview)}">
${origin ? `<link rel="canonical" href="${e(origin)}"><meta property="og:url" content="${e(origin)}">` : ''}
<link rel="icon" href="./assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="./assets/landing.css">
</head><body class="landing-page" data-page="landing">${renderLanding(data)}
<script type="module" src="./assets/landing.js"></script></body></html>`;
}
