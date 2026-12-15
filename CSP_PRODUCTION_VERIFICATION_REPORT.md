# CSP_PRODUCTION_VERIFICATION_REPORT.md

## Date
2026-12-15

## Scope
Verification of the production CSP issue reported for `https://jntuh-notes.vercel.app/` (Firebase Auth/Firestore/Firebase Installations/GA blocked by CSP, plus inline script/image violations).

## What was verified

### 1) Live production HTTP response headers (actual)
Command:
```bash
curl.exe -s -D - -o NUL https://jntuh-notes.vercel.app/
```

Observed (live):
- Single `Content-Security-Policy` header present.
- No `Content-Security-Policy-Report-Only` header observed.
- Deployed CSP currently contains:
  - `script-src 'self' https://www.googletagmanager.com`
  - `img-src 'self' data:`
  - `connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com`
- `x-vercel-cache: HIT`
- `server: Vercel`

**Production header verification status:** **FAIL (for full required fix)** — deployed CSP is missing `https://firebase.googleapis.com` in `connect-src` and missing GTM/GA image sources in `img-src`; deployed page still contains inline scripts that are blocked by current `script-src`.

### 2) Local source/config verification (after fix)
- `vercel.json` JSON parse: **PASS**.
- Local `vercel.json` CSP now includes:
  - `img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com`
  - `connect-src ... https://firebase.googleapis.com` (plus previously required Firebase/GA endpoints)
- `index.html` inline GA consent/config script externalized to `/gtag-init.js`: **PASS**.
- `index.html` inline theme prepaint script externalized to `/theme-init.js`: **PASS**.
- Vite env replacement preserved via `<meta name="analytics-consent-required" content="%VITE_REQUIRE_CONSENT%">`: **PASS** (dist shows `content="false"`).
- `npm run build`: **PASS**.
- Dist contains `dist/gtag-init.js` and `dist/theme-init.js` and references them: **PASS**.

### 3) CSP source audit
- Only CSP source found: `vercel.json` headers.
- No CSP meta tag in `index.html` / deployed HTML.
- No `_headers`, no middleware, no conflicting CSP config files.
- `firebase.json` has no hosting headers.

## Test matrix

| Test | Status | Evidence |
|---|---|---|
| Inspect effective production CSP on `https://jntuh-notes.vercel.app/` | PASS (inspection completed) | `curl -D -` captured live header; single CSP, no report-only |
| Identify conflicting CSP policies | PASS | No conflicting CSP sources/headers found; single enforced policy |
| Confirm previous vercel.json fix deployed | PASS (partially) | Live CSP already contains identitytoolkit/securetoken/firestore/firebaseinstallations/google-analytics entries from previous fix |
| Production CSP allows `https://firebase.googleapis.com` (connect-src) | **FAIL (current live)** / PASS (local fix) | Missing in live header; added in local `vercel.json` |
| Production CSP no longer blocks inline scripts | **FAIL (current live)** / PASS (local fix) | Live `script-src` has no inline allowance; local fix externalizes inline scripts |
| Production CSP allows GTM/GA image beacons (img-src) | **FAIL/UNKNOWN (current live)** / PASS (local fix) | Live `img-src` is `self data:` only; local fix adds specific GTM/GA image sources |
| `npm run build` | PASS | Build succeeded; gen-seo wrote 67 route docs and sitemap.xml |
| Live Firebase sign-up request not blocked by CSP | **BLOCKED** | Requires redeploy + browser DevTools verification |
| Live Firebase sign-in request not blocked by CSP | **BLOCKED** | Requires redeploy + browser DevTools verification |
| Actual sign-in tested on production | **BLOCKED** | No approved test credentials used; redeploy required first |
| Actual registration tested on production | **BLOCKED** | No approved test email/account creation authorized; redeploy required first |

## Why this is not claimed fixed
- The updated local fix has **not been deployed** to production yet.
- The live production CSP (checked now) still lacks `https://firebase.googleapis.com` and still blocks the page's inline scripts.
- No live browser sign-in/sign-up was executed against production after a redeploy.

## Exact next deployment/verification steps
1. Commit and push:
   - `vercel.json`
   - `index.html`
   - `public/gtag-init.js`
   - `public/theme-init.js`
2. Ensure Vercel Production deploys that commit for `jntuh-notes.vercel.app`.
3. Re-check headers:
   ```bash
   curl.exe -s -D - -o NUL https://jntuh-notes.vercel.app/
   ```
4. Confirm deployed CSP includes `https://firebase.googleapis.com` and the updated `img-src`.
5. In Chrome DevTools on production:
   - Confirm no CSP violation for `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, `firestore.googleapis.com`, `firebaseinstallations.googleapis.com`, `firebase.googleapis.com`.
   - Confirm no inline-script CSP violation from `index.html` theme/gtag init.
   - Confirm `/v1/accounts:signInWithPassword` and `/v1/accounts:signUp` are not blocked by CSP.
6. Test with approved credentials only:
   - Sign up (approved test email) / existing-email error
   - Sign in valid / wrong password / unregistered email
   - Password reset, refresh persistence, sign out

## Final status
- **Root cause identified:** Yes (deployed CSP missing `firebase.googleapis.com`; inline scripts in index.html blocked by CSP; img-src too restrictive for GA/GTM beacons).
- **Conflicting CSP policies:** None found.
- **Minimal local fix applied:** Yes.
- **Build:** PASS.
- **Production fixed/verified live:** **NO (BLOCKED pending redeploy + live browser/Firebase testing).**