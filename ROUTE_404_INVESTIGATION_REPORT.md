# ROUTE_404_INVESTIGATION_REPORT.md

## Date
2026-12-15

## 1. Executive summary

The reported 404s for `/signin` and `/admin` are **real Vercel-level 404s** (not React Router NotFound pages). Production checks show `HTTP 404` with `X-Vercel-Error: NOT_FOUND` and plain body `The page could not be found`.

The root cause is a **deployment/routing mismatch in the hybrid prerendered-SPA setup**:
- `vercel.json` enables `"cleanUrls": true` and also defines a SPA rewrite `/(.*) -> /index.html`.
- `scripts/gen-seo.mjs` prerenders only a subset of real app routes into `dist/<route>.html` and `dist/<route>/index.html`.
- Vercel serves prerendered clean URLs correctly when the matching `.html` file exists.
- For routes with no prerendered file (including `/signin`, `/signup`, `/forgot-password`, `/account`, `/admin`, admin subroutes, and unknown paths), Vercel returns a 404 instead of falling back to `index.html`.
- Result: direct URL access/refresh fails for non-prerendered SPA routes; prerendered SEO routes still work.

No fix was applied (investigation only, per instruction).

## 2. Confirmed root cause of `/signin`

**Root cause (confirmed):** `/signin` is a valid React Router route (`src/App.jsx`: `<Route path="/signin" element={<SignIn />} />`) but is **not prerendered** by `scripts/gen-seo.mjs`, and there is no `dist/signin.html` / `dist/signin/index.html`. With `cleanUrls: true`, Vercel returns a 404 at the edge/filesystem layer for the missing clean URL target. The SPA rewrite is not rescuing it.

**Evidence:**
- Live: `curl https://jntuh-notes.vercel.app/signin` => `HTTP/1.1 404 Not Found`, `X-Vercel-Error: NOT_FOUND`, body `The page could not be found`.
- Live SPA-prerendered comparison: `/sitemaps` => `200`, `/years` => `200`.
- Dist: `no signin.html`, `no signin/index.html`; `sitemaps.html exists`.
- Source route exists: `src/App.jsx` line with `/signin`.
- SEO metadata exists for signin in `src/lib/seo.js` / `src/lib/meta.js`, but gen-seo does not include it.

**Classification:** Vercel-level 404 caused by missing prerendered clean-URL asset + cleanUrls/filesystem routing behavior (not a React Router route-definition bug).

## 3. Confirmed root cause of `/admin`

**Root cause (confirmed):** `/admin/*` is a valid React Router route (`src/App.jsx`: `<Route path="/admin/*" element={<AdminApp/>} />`) but the admin routes are **not prerendered** by `scripts/gen-seo.mjs`, and there is no `dist/admin.html` / `dist/admin/index.html`. Vercel returns a 404 for `/admin` (and would for admin subroutes) for the same reason as `/signin`.

**Evidence:**
- Live: `curl https://jntuh-notes.vercel.app/admin` => `HTTP/1.1 404 Not Found`, `X-Vercel-Error: NOT_FOUND`.
- Dist: `no admin.html`, `no admin/index.html`.
- Source route exists: `src/App.jsx` admin lazy route + `src/pages/admin/AdminApp.jsx` nested routes (`login`, `dashboard`, `analytics`, `pdf-activity`, `channels`).

**Classification:** Same Vercel-level routing/deployment issue as `/signin` (not an auth-guard redirect; guard never loads because Vercel 404 happens before SPA).

## 4. Complete discovered route inventory

Source of truth: `src/App.jsx`, `src/pages/admin/AdminApp.jsx`, and `scripts/gen-seo.mjs`.

| Route | Expected page | Public/protected | Source definition | Prerendered by gen-seo | Prod direct URL (HTTP) | Status |
|---|---|---|---|---|---|---|
| `/` | Home | Public | `App.jsx` `<Route path="/" element={<Home />} />` | Yes | 200 | PASS (prerendered) |
| `/years` | Year select | Public | `App.jsx` `/years` | Yes | 200 | PASS |
| `/year/:yearId` (`/year/1..4`) | Year subjects | Public (dynamic) | `App.jsx` `/year/:yearId`; gen-seo generates 1-4 | Yes (1-4) | `/year/1` = 200 | PASS (known IDs) |
| `/code` | Learn Code | Public | `App.jsx` `/code` | Yes | Not separately probed; `code.html` exists in dist | LIKELY PASS |
| `/subject/:groupId/:folderId` | Subject page | Public (dynamic) | `App.jsx` `/subject/:groupId/:folderId`; gen-seo generates year1-4 folder routes | Yes (year1-4 folders) | Not probed individually | LIKELY PASS for prerendered subjects |
| `/search` | Search page | Public | `App.jsx` `/search` | Yes (noindex) | Not probed; `search.html` exists | LIKELY PASS |
| `/questions/:category` | Questions page | Public (dynamic) | `App.jsx` `/questions/:category` | Partial (`guaranteed`, `short` only) | `/questions/guaranteed`=200, `/questions/short`=200, `/questions/important`=404 (Vercel) | PARTIAL |
| `/signin` | Sign in | Public | `App.jsx` `/signin` | No | 404 (Vercel) | **FAIL** |
| `/signup` | Create account | Public | `App.jsx` `/signup` | No | 404 (Vercel) | **FAIL** |
| `/forgot-password` | Forgot password | Public | `App.jsx` `/forgot-password` | No | 404 (Vercel) | **FAIL** |
| `/account` | Student account | Protected (client-side guard) | `App.jsx` `/account` wrapped in `ProtectedRoute` | No | 404 (Vercel) | **FAIL** (blocked before guard) |
| `/privacy-policy` | Privacy policy | Public | `App.jsx` `/privacy-policy` | Yes | Not probed; file exists | LIKELY PASS |
| `/terms-and-conditions` | Terms & conditions | Public | `App.jsx` `/terms-and-conditions` | Yes | Not probed; file exists | LIKELY PASS |
| `/sitemaps` | Site map | Public | `App.jsx` `/sitemaps` | Yes | 200 | PASS |
| `*` | NotFound (React) | Public | `App.jsx` catch-all | No (no SPA fallback served) | `/random-page-xyz` = 404 (Vercel) | **FAIL (wrong 404 layer)** |
| `/admin` | Admin index -> dashboard redirect | Admin-guarded (inside AdminApp/RequireAdmin) | `App.jsx` `/admin/*`; `AdminApp.jsx` index redirect | No | 404 (Vercel) | **FAIL** |
| `/admin/login` | Admin login | Public admin login page | `AdminApp.jsx` `path="login"` | No | Not probed; expected 404 by same pattern | **LIKELY FAIL** |
| `/admin/dashboard` | Admin dashboard | Admin-guarded | `AdminApp.jsx` + `RequireAdmin` | No | Not probed; expected 404 | **LIKELY FAIL** |
| `/admin/analytics` | Admin analytics | Admin-guarded | `AdminApp.jsx` + `RequireAdmin` | No | Not probed; expected 404 | **LIKELY FAIL** |
| `/admin/pdf-activity` | Admin PDF activity | Admin-guarded | `AdminApp.jsx` + `RequireAdmin` | No | Not probed; expected 404 | **LIKELY FAIL** |
| `/admin/channels` | Admin channels | Admin-guarded | `AdminApp.jsx` + `RequireAdmin` | No | Not probed; expected 404 | **LIKELY FAIL** |
| `/admin/*` (unknown admin path) | Redirects to dashboard | Admin area | `AdminApp.jsx` catch-all | No | Not probed; expected 404 | **LIKELY FAIL** |

## 5. Routes that work and routes that fail (production evidence)

### Confirmed working (HTTP 200)
- `/` (200)
- `/years` (200)
- `/year/1` (200)
- `/sitemaps` (200)
- `/questions/guaranteed` (200)
- `/questions/short` (200)

Also expected working because prerendered files exist in dist: `/code`, `/search`, `/privacy-policy`, `/terms-and-conditions`, year 1-4, subject routes, question category prerendered routes.

### Confirmed failing (Vercel 404)
- `/signin` (404, `X-Vercel-Error: NOT_FOUND`)
- `/signup` (404)
- `/forgot-password` (404)
- `/account` (404)
- `/admin` (404)
- `/random-page-xyz` (404 Vercel, should be SPA NotFound)
- `/questions` (404 Vercel, no index route/prerender)
- `/questions/important` (404 Vercel; React would also treat as NotFound category, but Vercel blocks before SPA)

### Pattern
All confirmed-failing routes lack prerendered `dist/<route>.html` / `dist/<route>/index.html` files. All confirmed-working routes have prerendered files.

## 6. Vercel-level or React-level?

**Vercel-level.**

Evidence:
- Failing routes return Vercel's plain-text NOT_FOUND body (`The page could not be found` / `NOT_FOUND`), not the React app shell and not React Router's NotFound UI.
- Response includes `X-Vercel-Error: NOT_FOUND`.
- Response still includes project CSP/security headers from `vercel.json` (so vercel config is active).
- Working prerendered routes return 200.

React Router route definitions for `/signin` and `/admin/*` exist and are correct in source.

## 7. Relevant source files and line references

- `src/App.jsx` (route definitions): public routes include `/signin` (~line 102), `/signup` (103), `/forgot-password` (104), `/account` (105-112, wrapped by `ProtectedRoute`), catch-all `*` (116); admin route `/admin/*` lazy-loaded (121-128).
- `src/pages/admin/AdminApp.jsx`: admin nested routes `login`, index redirect to `dashboard`, `dashboard`, `analytics`, `pdf-activity`, `channels`, admin `*` redirect (lines ~39-55).
- `src/components/ProtectedRoute.jsx`: client-side guard redirects unauthenticated users to `/signin?next=...` (only relevant after SPA loads; currently not reached on direct prod access).
- `scripts/gen-seo.mjs`: prerender inventory includes home/years/year1-4/subject(year1-4)/questions guaranteed+short/code/search/privacy/terms/sitemaps only; does **not** include signin/signup/forgot-password/account/admin routes (lines ~44-103).
- `vercel.json`: `"cleanUrls": true` and rewrite `/(.*) -> /index.html` plus security headers (lines 1-33). Headers are active in production; rewrite fallback is not rescuing cleanUrl misses.
- `dist/` build output: contains prerendered files for generated routes; missing `signin.*`, `signup.*`, `forgot-password.*`, `account.*`, `admin.*`, and no `404.html`.

## 8. Recommended minimal fix (NO changes applied)

Recommended (minimal, architecture-consistent):

1. **Extend `scripts/gen-seo.mjs` route inventory** to prerender real app routes that are currently missing:
   - `/signin` (noindex)
   - `/signup` (noindex)
   - `/forgot-password` (noindex)
   - `/account` (noindex)
   - `/admin` (noindex) and/or `/admin/login` (noindex)
   - admin subroutes used by direct navigation/refresh: `/admin/dashboard`, `/admin/analytics`, `/admin/pdf-activity`, `/admin/channels` (all noindex)

   Implementation detail: add route descriptors for these paths and ensure `seoFor()`/meta returns appropriate noindex metadata (meta.js already contains signin/signup/forgot-password/account entries; admin currently resolves to a fallback noindex page title but should be made explicit/clean).

2. **Add SPA fallback `404.html` generation** in `gen-seo.mjs` (copy the built `index.html` template to `dist/404.html`) so unknown/non-prerendered paths serve the React app shell instead of Vercel's plain NOT_FOUND page. This restores React Router `NotFound` UX for true unknown URLs and provides safety for future routes.
   - Note: Vercel will return HTTP 404 status when serving `404.html`; this is correct for unknown URLs. Real routes should be prerendered so they return 200.

3. **Keep `vercel.json` cleanUrls/headers as-is** (unless verification shows 404.html alone is insufficient). Avoid risky routing rewrites.

**Why this is minimal:** it fits the existing prerender+cleanUrls design, requires no UI/auth/Firestore changes, no deps, and fixes direct URL/refresh for the missing real routes.

## 9. Risks and possible side effects

- **If only gen-seo routes are added but no 404.html:** any future/forgotten SPA route will still Vercel-404. `404.html` fallback mitigates this.
- **404.html returns HTTP 404 status:** acceptable for unknown routes, but if a real route is forgotten and relies on 404.html fallback it will render in SPA but with 404 status (bad for SEO/canonical). Mitigation: prerender all known real routes.
- **Admin prerendered pages:** should be `noindex,nofollow` (already enforced in AdminApp meta effect, but prerendered head should also be noindex).
- **`/account` prerendering:** safe; page already handles auth loading/guard client-side after SPA loads.
- **No UI/auth changes:** none.
- **`/questions` (index) has no app route:** currently Vercel 404; with 404.html fallback it would become React NotFound (better UX) but still 404 status. Consider adding an explicit redirect/route only if desired (not required now).

## 10. Production verification steps (after approved fix)

1. Build: `npm run build` and confirm dist contains `signin.html`, `signup.html`, `forgot-password.html`, `account.html`, `admin.html`/admin subroute files, and `404.html`.
2. Deploy to Vercel (same branch/project).
3. Check headers/status directly:
   - `curl.exe -s -o NUL -w "%{http_code}" https://jntuh-notes.vercel.app/signin` => 200
   - `/signup`, `/forgot-password`, `/account` => 200
   - `/admin`, `/admin/login`, `/admin/dashboard`, `/admin/analytics`, `/admin/pdf-activity`, `/admin/channels` => 200
   - `/sitemaps`, `/years`, `/questions/guaranteed` => still 200
   - `/random-page-xyz` => serves SPA NotFound (status may be 404 via 404.html, but body should be React app)
4. Browser tests (direct open + refresh):
   - Open `/signin` directly, refresh.
   - Open `/admin` directly, refresh; confirm admin login/app loads (not Vercel 404).
   - Open `/account` signed out (should load SPA then redirect to signin?next=...).
   - Open `/account` signed in (after auth fix deployed).
5. Confirm no UI/route behavior regressions on existing prerendered pages.

## Audit limitations
- I could not use a real browser session for click/navigation/refresh testing on production; verification used HTTP status checks and source/dist inspection.
- I did not probe every subject route URL individually (many), but confirmed the generation pattern and representative routes.
- Vercel dashboard settings (project root/framework overrides) were not inspectable; vercel.json behavior was confirmed via live response headers.