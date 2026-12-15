# ROUTE_404_FIX_REPORT.md

## Date
2026-12-15

## Objective
Fix direct production URL access / browser refresh for existing JNTUH Notes SPA routes that were returning Vercel-level 404s (confirmed in `ROUTE_404_INVESTIGATION_REPORT.md`).

## Root cause (confirmed)
- `vercel.json` uses `cleanUrls: true` and a SPA rewrite (`/(.*) -> /index.html`).
- `scripts/gen-seo.mjs` prerendered only a subset of real routes.
- Routes without prerendered `dist/<route>.html` / `dist/<route>/index.html` (including `/signin`, `/signup`, `/forgot-password`, `/account`, `/admin*`) were resolved by Vercel as missing clean URLs and returned **Vercel NOT_FOUND (404)** before the SPA loaded.
- No `dist/404.html` SPA fallback existed, so unknown/non-prerendered paths also returned Vercel plain 404 instead of the React app.

## Implementation (minimal)

### 1) `scripts/gen-seo.mjs` (updated)
Added prerender descriptors for missing real app routes (noindex, excluded from sitemap):
- `/signin`
- `/signup`
- `/forgot-password`
- `/account`
- `/admin`
- `/admin/login`
- `/admin/dashboard`
- `/admin/analytics`
- `/admin/pdf-activity`
- `/admin/channels`

Also:
- Added sitemap exclusion set for noindex utility/auth/admin kinds (`search`, `signin`, `signup`, `forgot-password`, `account`, `admin`).
- Generated `dist/404.html` SPA fallback from the built app shell template with notfound/noindex SEO metadata so React Router can render the existing NotFound component for unknown URLs.

### 2) `src/lib/seo.js` (small metadata consistency fix)
- Added explicit `admin` SEO kind (noindex, clear admin title/description, breadcrumb label support).
- Marked `signin`, `signup`, `forgot-password` as `noindex, follow` (auth pages) to satisfy the required noindex metadata for auth/account/admin prerendered pages.

### 3) `src/lib/meta.js` (small route-meta consistency fix)
- Added `/admin` and `/admin/*` path handling in `describeRoute()` so client-side route metadata resolves admin routes explicitly as `kind: "admin"` with real labels (noindex via seo rules).

## Preserved (not changed)
- `vercel.json` security headers and `cleanUrls` preserved.
- No broad/unnecessary rewrites added.
- No Firebase config/auth logic changes.
- No Firestore rules/schema changes.
- No admin authorization/security guard changes.
- No page UI/layout/style changes.
- No dependencies added.

## Changed files
- `scripts/gen-seo.mjs`
- `src/lib/seo.js`
- `src/lib/meta.js`

## Build verification
Command:
```bash
npm run build
```

Result: **PASS**
- Vite build completed.
- `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

## Generated route files verified (present)
- `dist/signin.html` (+ `dist/signin/index.html`)
- `dist/signup.html`
- `dist/forgot-password.html`
- `dist/account.html`
- `dist/admin.html`
- `dist/admin/login.html` (+ index)
- `dist/admin/dashboard.html` (+ index)
- `dist/admin/analytics.html` (+ index)
- `dist/admin/pdf-activity.html` (+ index)
- `dist/admin/channels.html` (+ index)
- `dist/404.html`

Spot-check metadata:
- `signin.html`: `Sign In | JNTUH Notes`, `noindex, follow`
- `admin/login.html`: `Admin Login | JNTUH Notes Admin`, `noindex, follow`
- `404.html`: `Page Not Found | JNTUH Notes`, `noindex, follow`
- App shell present (`id="root"`, built asset scripts).

## Notes / limitations
- This fixes the confirmed routing cause in source/build output, but **production is not verified until deployed**.
- `dist/404.html` means unknown URLs will be served with the SPA shell (React NotFound renders client-side) but the HTTP status from static hosting may be 404; this is acceptable for unknown routes. Real routes are prerendered to return 200.
- Dynamic alias paths not prerendered (e.g. `/year/1st-year`) will use SPA fallback (404.html) rather than a prerendered 200 file; canonical paths are prerendered.
- Admin subroutes beyond the known list (if any future route is added) should be added to gen-seo to keep clean-URL direct access returning 200.