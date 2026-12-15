# CSP_PRODUCTION_ROOT_CAUSE_REPORT.md

## Date
2026-12-15

## Reported symptom (production)
User tested `https://jntuh-notes.vercel.app/` and reported Chrome DevTools CSP violations blocking:
- `https://identitytoolkit.googleapis.com`
- `https://securetoken.googleapis.com`
- `https://firestore.googleapis.com`
- `https://firebaseinstallations.googleapis.com`
- `https://firebase.googleapis.com`
- Google Analytics endpoints
- Firebase Auth requests to `/v1/accounts:signUp` and `/v1/accounts:signInWithPassword`
- Inline scripts and images (also reported)

## Task 1 — Effective production CSP (actual HTTP response)

Command used:
```bash
curl.exe -s -D - -o NUL https://jntuh-notes.vercel.app/
```

Observed response headers (relevant):
- `HTTP/1.1 200 OK`
- `content-security-policy: default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com; frame-src https://drive.google.com; base-uri 'self'; form-action 'self'`
- `x-vercel-cache: HIT`
- `last-modified: Tue, 15 Dec 2026 09:33:19 GMT`
- No `Content-Security-Policy-Report-Only` header observed.
- No duplicate `Content-Security-Policy` header observed in the response.

### Production CSP findings
The deployed CSP already includes (from previous fix):
- `connect-src` allows: `self`, `www.googletagmanager.com`, `www.google-analytics.com`, `region1.google-analytics.com`, `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, `firestore.googleapis.com`, `firebaseinstallations.googleapis.com`.

The deployed CSP is missing:
- `https://firebase.googleapis.com` in `connect-src` (reported blocked; used by Firebase SDK endpoints such as Installations/app config flows).
- Any GA/GTM image source beyond `self data:` in `img-src` (reported blocked images; GTM/GA may emit image beacons).
- Inline script allowance/hashes/nonces for `script-src` (but the app currently contains inline scripts in `index.html`; see below).

## Task 2 — Vercel deployment/config inspection

- `vercel.json` exists at project root: `C:\Users\vijay\Downloads\New folder\vercel.json` (yes).
- `vercel.json` contains the CSP header and SPA rewrite; this is the source of the deployed header.
- `firebase.json` exists but only contains Firestore rules/indexes config (no hosting headers).
- No `public/_headers`, `netlify.toml`, middleware, or other header config files found.
- No CSP meta tag found in `index.html` or production HTML.
- The live response CSP matches the previously edited local `vercel.json` connect-src (including identitytoolkit/securetoken/firestore/firebaseinstallations). This indicates the previous `vercel.json` fix was deployed.
- I cannot inspect Vercel dashboard project-root/build settings or deployment logs from this environment. The live header evidence confirms the Vercel header is active.

## Task 3 — All CSP sources in project

Searched project for CSP/security-header sources (excluding `node_modules`/`dist`):
- `vercel.json` — **active CSP source** (deployed, confirmed by live header).
- `index.html` — no CSP meta tag; contains inline scripts (affected by CSP).
- `firebase.json` — no CSP/headers.
- No other `vercel.json`, no `_headers`, no `netlify.toml`, no middleware.

**Conflicting policies:** none found (single enforced CSP header, no meta CSP, no Report-Only header).

## Root cause(s)

### A. Confirmed deployed-CSP gap (blocks Firebase endpoint)
`https://firebase.googleapis.com` is not present in deployed `connect-src`, but the Firebase web SDK can call it (e.g. Firebase Installations / app configuration endpoints). The user-reported console violation for this endpoint is consistent with the deployed CSP.

### B. Inline scripts blocked by deployed CSP (source-code + CSP mismatch)
`index.html` contains two inline scripts:
1. GA consent/config initialization script (inline, sets up `dataLayer`/`gtag` consent/config).
2. Theme prepaint script (inline, applies saved light/dark theme before paint).

Deployed CSP `script-src` is `'self' https://www.googletagmanager.com` with no `'unsafe-inline'`, no hashes, and no nonce. Therefore these inline scripts are blocked by the active CSP. This matches the reported inline-script CSP violations.

### C. Image CSP gap (reported)
Deployed `img-src` is `'self' data:` only. GA/GTM may request image beacons/pixels (commonly `https://www.google-analytics.com` and/or `https://www.googletagmanager.com`). This matches reported blocked images. (Exact blocked image URLs were not available in the chat screenshot/text; fix limited to specific GA/GTM endpoints.)

### D. Why user may still see identitytoolkit/securetoken/firestore/firebaseinstallations as blocked
The live deployed CSP already allows these four endpoints. Possible explanations (cannot be proven without the original console screenshot/timestamp):
- The console output was captured before the previous deployment propagated/browser cache cleared.
- The browser cached an older CSP response.
- A service worker cached an older document response.

However, regardless of timing, the current deployed CSP still misses `https://firebase.googleapis.com` and still blocks the inline scripts present in the page. So production is not fully fixed.

## Files inspected
- `vercel.json`
- `firebase.json`
- `index.html`
- `public/` (no header files)
- `src/lib/firebase.js` (Firebase services used)
- `src/lib/analytics.js` (GA usage)
- `src/lib/userAuth.js`, `src/context/AuthContext.jsx` (auth flow context)
- Live response headers from `https://jntuh-notes.vercel.app/`
- Live HTML from `https://jntuh-notes.vercel.app/`
