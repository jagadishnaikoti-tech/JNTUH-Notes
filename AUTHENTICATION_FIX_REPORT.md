# AUTHENTICATION_FIX_REPORT.md

## Date
2026-12-15

## Objective
Fix the production Sign In / Create Account failure with the smallest safe change, without redesigning UI or changing Firebase auth architecture.

## Root cause addressed
`vercel.json` CSP `connect-src` only allowed `https://www.googletagmanager.com`, blocking Firebase Auth requests to Google Identity Toolkit / Secure Token endpoints. The browser-blocked requests surfaced as `auth/network-request-failed`.

## Files modified
1. `vercel.json` (CSP `connect-src` only)

## Exact change

### `vercel.json`
**Before (connect-src only):**
```
connect-src https://www.googletagmanager.com;
```

**After (connect-src only):**
```
connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com;
```

**Full CSP value after change (unchanged directives preserved):**
`default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com; frame-src https://drive.google.com; base-uri 'self'; form-action 'self'`

## Why this fix is safe / minimal
- **Preserves all existing security headers** (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) unchanged.
- **Preserves CSP** (did not remove it).
- **No wildcards** added (no `*` wildcard sources).
- **No `unsafe-eval`** and no weakening of script/style directives.
- Added only specific trusted endpoints required by services the app actually uses:
  - Firebase Auth: `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`
  - Firestore: `firestore.googleapis.com`
  - Firebase Installations/Analytics SDK: `firebaseinstallations.googleapis.com`
  - GA4 measurement: `www.google-analytics.com`, `region1.google-analytics.com`
  - `'self'` for same-origin requests
- No UI changes.
- No auth architecture changes.
- No Firestore rules/schema changes.
- No dependency changes.
- No secrets added/printed.

## What was intentionally NOT changed
- `src/lib/userAuth.js` — auth logic and error mapping already correct for known Firebase codes (including `auth/network-request-failed`).
- `src/lib/firebase.js` — initialization/env var usage is correct and already guarded.
- `src/context/AuthContext.jsx`, `src/pages/SignIn.jsx`, `src/pages/SignUp.jsx`, `src/pages/ForgotPassword.jsx`, `src/pages/Account.jsx` — no UI/flow changes needed.
- Firestore rules, Firebase console settings (cannot be changed from code here).

## Build result
- `npm run build` — **PASS** (Vite build completed, `gen-seo` wrote 67 route documents and sitemap.xml).

## Deployment note (required)
This fix lives in `vercel.json`. It takes effect only after the updated deployment is live on Vercel. The local Vite dev server does not apply `vercel.json` response headers, so local dev may not reproduce the production CSP block.

## Remaining manual Firebase Console / deployment steps
1. Redeploy the site to Vercel so the new CSP header is served.
2. In Firebase Console → Authentication → Sign-in method, confirm **Email/Password** is enabled.
3. In Firebase Console → Authentication → Settings → Authorized domains, confirm the production domain is listed (e.g. `jntuh-notes.vercel.app` and any custom domain used).
4. In Vercel project settings, confirm `VITE_FIREBASE_*` environment variables are set for Production (values must match the intended Firebase project). Do not expose values in code/logs.
5. After deploy, verify in browser DevTools Network/Console that requests to `identitytoolkit.googleapis.com` succeed (no CSP violation) during sign in / sign up.