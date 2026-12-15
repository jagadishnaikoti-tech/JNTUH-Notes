# CSP_PRODUCTION_FIX_REPORT.md

## Date
2026-12-15

## Objective
Fix the actual production CSP/config issues blocking Firebase Auth and related required requests, with minimal safe changes and no UI redesign.

## Root causes fixed

1. **Missing Firebase endpoint in CSP `connect-src`:** `https://firebase.googleapis.com` not allowed (reported blocked).
2. **Inline scripts blocked by CSP:** `index.html` contained two inline scripts (GA consent/init and theme prepaint) while `script-src` did not allow inline scripts. Fixed by externalizing scripts (no `unsafe-inline`, no hashes).
3. **GA/GTM image beacons potentially blocked by CSP:** `img-src` only allowed `self data:`. Added specific GTM/GA image sources.

## Files modified

1. `vercel.json` — updated CSP `connect-src` and `img-src` (minimal directive changes only).
2. `index.html` — replaced two inline scripts with external script references; added a meta tag to carry the Vite consent env value.
3. `public/gtag-init.js` — **new file** (externalized GA consent/config init; reads consent meta tag).
4. `public/theme-init.js` — **new file** (externalized theme prepaint script).

## Exact changes

### `vercel.json`
**Before:**
- `img-src 'self' data:;`
- `connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com;`

**After:**
- `img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com;`
- `connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com;`

All other CSP directives and all other response headers unchanged.

### `index.html`
- Replaced inline GA consent/config script with:
  - `<meta name="analytics-consent-required" content="%VITE_REQUIRE_CONSENT%" />`
  - `<script src="/gtag-init.js"></script>` (keeps gtag.js external script as-is)
- Replaced inline theme prepaint script with:
  - `<script src="/theme-init.js"></script>`

This removes inline-script CSP violations without adding `unsafe-inline`.

### `public/gtag-init.js` (new)
Contains the same GA consent/default/config logic previously inline. Reads consent requirement from `meta[name="analytics-consent-required"]` so Vite env replacement still works via the meta tag.

### `public/theme-init.js` (new)
Contains the same theme prepaint logic previously inline.

## Why this is safe / minimal
- CSP remains enforced (not removed).
- No unrestricted wildcards added.
- No `unsafe-eval` added.
- No `unsafe-inline` added.
- Only specific trusted endpoints added (`firebase.googleapis.com` for Firebase; GTM/GA domains for image beacons already used by analytics).
- Inline scripts were externalized (secure fix) rather than weakening `script-src`.
- No Firebase Auth architecture changes.
- No Firestore rules/schema changes.
- No UI/layout/style changes.
- No secrets added/exposed.

## Not changed / not claimed
- Did not modify Firebase Console settings (cannot do from code).
- Did not modify Vercel dashboard settings (cannot do from code).
- Did not add `stats.g.doubleclick.net` because it was not proven by available evidence; if console shows it, add specifically.
- Did not add wildcard GA regions; current explicit GA endpoints retained (`www.google-analytics.com`, `region1.google-analytics.com`).

## Build result
- `npm run build`: **PASS** (Vite production build succeeded; `gen-seo: wrote 67 route documents and sitemap.xml (66 URLs)`).
- Built output confirms external scripts/meta present in `dist/index.html` and `dist/gtag-init.js`, `dist/theme-init.js` emitted.

## Deployment steps required (exact)

The local code changes are not live until deployed. Because the production domain currently serves Vercel-cached content (`x-vercel-cache: HIT`), a new deployment is required.

1. Commit the changes:
   ```bash
   git add vercel.json index.html public/gtag-init.js public/theme-init.js
   git commit -m "Fix production CSP for Firebase auth and externalize inline scripts"
   ```
2. Push the commit to the branch connected to Vercel production (or the configured production branch):
   ```bash
   git push
   ```
3. In Vercel, confirm the deployment is for that commit and targets Production for `jntuh-notes.vercel.app`.
4. After deploy completes, hard-refresh / clear cached response and verify response headers:
   ```bash
   curl.exe -s -D - -o NUL https://jntuh-notes.vercel.app/
   ```
5. Confirm the live CSP includes `https://firebase.googleapis.com` in `connect-src` and the GTM/GA entries in `img-src`.
6. In Chrome DevTools (Console + Network), test sign-in/sign-up and confirm no CSP violations for Firebase/GA and no blocked inline scripts.

**Current local workspace note:** these fixes are in the working tree but are **not committed/deployed** by this agent.