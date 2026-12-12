# AGENT 2 — Admin Panel & Security QA Report (Testing Only)

## Scope
Read-only audit of admin panel and security posture for the JNTUH Notes Vite + React SPA. No source files were modified. No data was deleted. No secrets were exposed. No brute force / privilege escalation attempts were performed.

**In scope (inspected/tested):**
- Admin routing/mounting: `src/pages/admin/AdminApp.jsx`, `src/App.jsx`
- Auth/guard: `src/components/admin/AdminAuthContext.jsx`, `src/components/admin/RequireAdmin.jsx`, `src/lib/adminAuth.js`, `src/lib/firebase.js`, `src/pages/admin/AdminLogin.jsx`
- Admin UI/pages: `AdminLayout.jsx` (components/admin), `AdminDashboard.jsx`, `AdminAnalytics.jsx`, `AdminPdfActivity.jsx`, `AdminChannels.jsx`, `adminUi.jsx`
- Unrouted admin artifacts: `AdminAlerts.jsx`, `AdminScrape.jsx`, `AdminIngest.jsx`, `AdminDashboard.original.jsx`, `pages/admin/AdminLayout.jsx`
- Data libs used by admin: `src/lib/analyticsQuery.js`, `src/lib/useAnalyticsData.js`, `src/lib/channels.js`, `src/lib/social.js`, `src/lib/analytics.js`
- Security/config: `firestore.rules`, `firebase.json`, `firebase.staging.json`, `vite.config.js`, `vercel.json`, `.env.example`, `.gitignore`, `index.html`, `src/lib/head.js`, `src/lib/seo.js`, `src/lib/meta.js`, `dist/assets/*` (bundle presence/pattern scan only)
- Live HTTP reachability checks against local dev server

**Out of scope / not performed:** destructive actions, credential guessing, external service attacks, Firestore write/delete tests, authenticated admin CRUD against live project.

## Environment
- Date: 2026-12-12
- Workspace: `C:\Users\vijay\Downloads\New folder` (git repo present)
- App stack (observed): Vite + React SPA, React Router, Firebase Auth + Firestore (lazy-loaded), Vercel-style SPA rewrite
- Local dev server: reachable at `http://localhost:5173/` (HTTP 200). **Note:** prompt stated `http://127.0.0.1:5173/`; port 5173 is listening on IPv6 loopback (`[::1]:5173`, PID observed via `netstat`) and `127.0.0.1:5173` was not connectable from PowerShell in this environment. `localhost:5173` responded.
- Browser tool (`tools.browser.*`): **DISCONNECTED** (`browser.disconnected` — no desktop browser connected to session). UI interaction/screenshot evidence could not be captured via browser tool.
- Credentials: `TEST_USERNAME` / `TEST_PASSWORD` not provided (not set in env). No admin credentials available. Authenticated admin tests BLOCKED.

## Tests Executed (Read-only)

| ID | Test | Method | Result | Evidence / Notes |
|---|---|---|---|---|
| T1 | Admin route mounting is lazy/split from public bundle | Code inspection (`src/App.jsx`) | PASS | `AdminApp` lazy-imported (`lazy(() => import("./pages/admin/AdminApp.jsx"))`), mounted under `/admin/*` inside `<Suspense>`, separate from public `<Layout>`. |
| T2 | Admin routes & guard structure | Code inspection (`AdminApp.jsx`, `RequireAdmin.jsx`, `AdminAuthContext.jsx`) | PASS (with findings) | Routes: `/admin/login` public; protected children behind `<RequireAdmin>` + `<AdminLayout>`: `index -> dashboard`, `dashboard`, `analytics`, `pdf-activity`, `channels`, `* -> dashboard`. Guard checks `status`: loading spinner; unconfigured notice; signed-out/forbidden => `<Navigate to="/admin/login" replace state={{from, reason}} />`; admin => `<Outlet/>`. |
| T3 | Admin login page loads (unauthenticated) | HTTP GET `http://localhost:5173/admin/login` | PASS (shell-level) | Returned 200 with SPA shell (`index.html`, root div present). Client-rendered UI not verifiable without browser. |
| T4 | Protected admin route guard redirect when unauthenticated | Code inspection + HTTP shell check | BLOCKED (live UI) / PASS (code) | HTTP `GET /admin/dashboard` returns 200 SPA shell (expected for SPA rewrite). Actual client-side redirect to `/admin/login` enforced by `RequireAdmin` code; could not visually confirm because browser tool disconnected and no creds/session. |
| T5 | Admin area noindex | Code inspection (`AdminApp.jsx` `useAdminHead`, `meta.js`/`seo.js`) | PASS (partial) | `useAdminHead()` sets/creates `<meta name="robots" content="noindex, nofollow">` on mount. `meta.js` falls through unknown routes to `notfound`; `seo.js` gives notfound `noindex, follow` and canonical to requested admin URL. Runtime meta is stronger (`noindex,nofollow`) but initial/static head for /admin is not explicitly admin-aware. |
| T6 | Public analytics excludes admin paths | Code inspection (`src/lib/analytics.js`) | PASS | `trackPageView` returns early when `!path || path.startsWith("/admin")`. |
| T7 | Admin Firebase auth model | Code inspection (`adminAuth.js`, `firebase.js`) | PASS (design) / FAIL (bug) | Uses Firebase Auth email/password, session persistence (`browserSessionPersistence`), custom claim `admin===true` checked via `getIdTokenResult(user, true)` (force refresh). Sign-out on forbidden in login page. **But `signInAdmin` returns `cred.user` (undefined) — see AG2-001.** |
| T8 | Firestore security rules review | Code inspection (`firestore.rules`) | PASS (core controls) with observations | Admin read gated by `isAdmin()` (`request.auth.token.admin == true`). `analyticsEvents`: public create allowed only for validated shape; read admin-only; update/delete denied. `analyticsDaily`: read admin-only, write denied. `channels`: public read only when `resource.data.active == true`; create/update admin + schema validation; delete admin. `settings/public`: public read, admin write. `users/{uid}`: self-read only, write admin-only. Default deny. |
| T9 | Storage rules / Firebase storage config | File inspection | NOT FOUND / OBSERVATION | No `storage.rules` file present. `firebase.json` configures Firestore rules/indexes only. No Storage usage observed in inspected admin code. |
| T10 | Secrets exposure scan (source/dist) | Pattern scan (no secret values printed) | PASS (no private secrets found) / OBSERVATION | `.env.local` exists (gitignored by `*.local`; `.gitignore` also ignores service account patterns). `.env.example` contains placeholders only. Dist admin bundle (`AdminApp-DGZOkALm.js`) scan: no `AIza`, `serviceAccount`, `private_key`, `BEGIN PRIVATE`, `firebase-adminsdk`, `sk-`. Dist main bundle (`index-Ka6QgY6l.js`) contains `AIza` pattern (1 match) — consistent with Firebase *web* API key baked by Vite build; Firebase web config is public by design per `.env.example` comment, but should be treated as public identifier and protected by rules/App Check/rate controls. No service-account/private-key patterns found. |
| T11 | Security headers / hosting config | `vercel.json`, `index.html`, `vite.config.js` | FAIL (missing) | `vercel.json` only has `cleanUrls` + SPA rewrite; no security headers (CSP, X-Frame-Options/frame-ancestors, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS). No CSP meta in `index.html`. |
| T12 | Admin CRUD/UI modules (authenticated) | Code inspection | BLOCKED (live) / PARTIAL PASS (code) | Channels module has list/create/update/delete/toggle-active UI and uses Firestore calls in `src/lib/channels.js`; validation present (name required, URL http/https). Analytics/PDF dashboards read-only. No destructive admin actions beyond channel delete (confirm prompt) and ignore/return actions in unrouted ingest page. Live CRUD not executable without admin creds. |
| T13 | Channels input validation & link safety | Code inspection | PASS | `isValidUrl` requires http/https; form blocks empty name/invalid URL. Links rendered with `target="_blank" rel="noopener noreferrer"`. Firestore rules also validate channel schema/URL pattern. |
| T14 | XSS surface review (code) | Code inspection | PASS (no obvious sink) | Admin pages render data via React JSX text/attributes; no `dangerouslySetInnerHTML`, no `innerHTML` assignment found in inspected admin files. User-controlled Firestore fields (titles, paths, URLs) are rendered as text. |
| T15 | Open redirect review | Code inspection | PASS | Login redirect uses `location.state?.from || "/admin/dashboard"` passed to React Router `<Navigate>` (client-side route). No `window.location =` from query param. `signOutAdmin` just signs out. Links are static/internal. |
| T16 | Unrouted/dead admin code | File/code inspection | OBSERVED (risk/quality) | `AdminAlerts.jsx` and `AdminScrape.jsx` are empty (0 bytes). `pages/admin/AdminLayout.jsx` is empty (0 bytes). `AdminDashboard.original.jsx` appears to be duplicate/legacy. `AdminIngest.jsx` is unrouted but imports `observeStagingAuth/signInToStaging/signOutStaging` from `adminAuth.js` which does not export them (confirmed by grep) — broken dead code. |
| T17 | Admin-authenticated dashboard/analytics/channels/pdf-activity live behavior | Browser/UI | BLOCKED | No admin credentials / no browser connection. Cannot verify data load, permission-denied handling live, charts, CRUD success, or sign-out flow end-to-end. |

## Findings

### AG2-001 — `signInAdmin` returns undefined identifier after successful Firebase sign-in (login break)
- **Severity:** High
- **Status:** Confirmed (code)
- **Location:** `src/lib/adminAuth.js:52`
- **Evidence:** `const credential = await signInWithEmailAndPassword(auth, email.trim(), password);` followed by `return cred.user;` (`cred` is undefined). `AdminLogin.jsx` awaits `signInAdmin(...)` inside try/catch and on error shows "Sign-in failed. Please try again."
- **Impact:** Successful Firebase authentication can throw a `ReferenceError` before returning, causing the UI to display a sign-in failure. Auth state may still change via `onAuthStateChanged` (race), but UX is broken/unreliable and may block legitimate admin access.
- **Repro (code-level):** Inspect `adminAuth.js` line 52; any successful sign-in path hits undefined `cred`.
- **Recommendation:** Return `credential.user` (or return nothing) and add a unit/integration test for successful login.

### AG2-002 — Admin PDF Activity tables destructure objects as arrays (data renders blank)
- **Severity:** Medium
- **Status:** Confirmed (code)
- **Location:** `src/pages/admin/AdminPdfActivity.jsx:128`, `:153`; data shape from `src/lib/analyticsQuery.js` (`bySubject`/`byYear` are arrays of objects `{subject,count}` / `{yearName,count}`)
- **Evidence:** `stats.bySubject.slice(0, 12).map(([subject, count]) => ...)` and `stats.byYear.map(([yearName, count]) => ...)` use tuple destructuring on objects.
- **Impact:** When PDF click data exists, Subject and Academic Year tables will render rows with undefined key/values, hiding analytics.
- **Recommendation:** Map object properties (`({subject, count}) => ...`, `({yearName, count}) => ...`).

### AG2-003 — Missing web security headers for admin-capable SPA
- **Severity:** Medium
- **Status:** Confirmed (config)
- **Location:** `vercel.json` (no `headers`), `index.html` (no CSP)
- **Evidence:** `vercel.json` contains only `cleanUrls` and SPA rewrite. No CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`/`X-Frame-Options`, or HSTS configuration observed.
- **Impact:** Reduced defense-in-depth against clickjacking, MIME sniffing, referrer leakage, and script injection impact. Especially relevant because admin auth runs in-browser.
- **Recommendation:** Add security headers at hosting layer (Vercel headers). At minimum: `Content-Security-Policy` (carefully scoped for Firebase/GA/fonts), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (least privilege), `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`, and HSTS.

### AG2-004 — Public analytics event creation is unauthenticated by design (spam/poisoning risk)
- **Severity:** Low (accepted design tradeoff) / Medium for data integrity
- **Status:** Confirmed (rules/code)
- **Location:** `firestore.rules` (`analyticsEvents` allow create with schema validation only), `src/lib/analytics.js`
- **Evidence:** Any client can create valid `page_view`/`pdf_click` events; no auth, no App Check, no rate limit in rules. Rules do enforce strict schema/key allowlist and deny update/delete/read.
- **Impact:** Analytics dashboard can be polluted with fake events (data integrity/availability of trustworthy metrics). No sensitive data exposure due to read restriction.
- **Recommendation:** Consider Firebase App Check, rate limiting (Cloud Function/Extension), quotas/alerting, and/or backend-only ingestion for higher-trust metrics. Keep schema validation.

### AG2-005 — Unrouted/broken admin artifacts present in source
- **Severity:** Low
- **Status:** Confirmed (code)
- **Location:** `src/pages/admin/AdminAlerts.jsx` (empty), `src/pages/admin/AdminScrape.jsx` (empty), `src/pages/admin/AdminLayout.jsx` (empty), `src/pages/admin/AdminDashboard.original.jsx` (legacy duplicate), `src/pages/admin/AdminIngest.jsx` (unrouted)
- **Evidence:** `AdminApp.jsx` routes only dashboard/analytics/pdf-activity/channels/login. `AdminIngest.jsx` imports `observeStagingAuth`, `signInToStaging`, `signOutStaging` from `../../lib/adminAuth.js`, but those exports do not exist in `adminAuth.js` (grep confirmed). Empty files confirmed by zero-byte hash/content.
- **Impact:** No direct runtime exposure via router; increases maintenance confusion and risk of accidental future wiring of broken/incomplete privileged UI. `AdminIngest` would fail to compile/render if routed.
- **Recommendation:** Remove or archive dead files; if Ingest is intended, restore missing staging-auth exports and route deliberately behind guard + tests.

### AG2-006 — No Firebase Storage rules file present
- **Severity:** Informational / Low
- **Status:** Confirmed (file absence)
- **Location:** repo root (no `storage.rules`); `firebase.json` has no storage section
- **Evidence:** File check showed `storage.rules missing`.
- **Impact:** No current evidence of Storage use in inspected admin code. If Storage is enabled later or already enabled in project, rule posture is not codified in repo.
- **Recommendation:** Add explicit `storage.rules` (deny-by-default unless needed) and track in `firebase.json`.

### AG2-007 — Admin route SEO fallback is generic notfound metadata before runtime noindex
- **Severity:** Informational
- **Status:** Confirmed (code)
- **Location:** `src/lib/meta.js` (falls through to `notfound` for `/admin/*`), `src/lib/seo.js` (`NOINDEX_ROBOTS = "noindex, follow"` for notfound), `src/pages/admin/AdminApp.jsx` (sets `noindex, nofollow` on mount)
- **Evidence:** No admin case in `describeRoute`; notfound returns noindex but canonical is the admin URL and title is "Page Not Found".
- **Impact:** Minor SEO/canonical oddity; not a data leak. Runtime sets stricter nofollow. Crawlers that don't execute JS may see notfound/noindex, which is acceptable.
- **Recommendation:** Add explicit admin route meta (`noindex,nofollow`, neutral title, noindex canonical handling) for clarity.

## Security Observations (Confirmed vs Suspected)

### Confirmed
- **Good:** Admin auth is Firebase Auth + server-enforced custom claim (`admin==true`) checked in Firestore rules; client also force-refreshes token claims (`getIdTokenResult(user, true)`).
- **Good:** Admin area is lazy-loaded (code-split) and not inside public layout.
- **Good:** Admin page sets runtime `noindex,nofollow` and analytics tracker ignores `/admin` paths.
- **Good:** Firestore rules are deny-by-default for unspecified paths; analytics writes are schema-validated; channels public reads limited to active records; settings public doc is explicitly named.
- **Good:** No `dangerouslySetInnerHTML`/`innerHTML` sinks observed in admin code; external links use `rel="noopener noreferrer"`.
- **Good:** No service-account/private-key patterns found in source/dist scan; `.env.local` and service account patterns are gitignored.
- **Good:** Firebase web API key presence in client bundle is expected/public by design (not a private secret).
- **Bad (confirmed):** Login handler has undefined variable bug (`cred.user`) that can break sign-in UX (AG2-001).
- **Bad (confirmed):** PDF activity subject/year tables use wrong destructuring (AG2-002).
- **Bad (confirmed):** No security headers/CSP configured in vercel/index (AG2-003).

### Suspected / Needs Live Confirmation
- **Suspected:** AG2-001 may fully block admin login in practice; live confirmation blocked by missing creds/browser.
- **Suspected:** Firebase project may or may not have App Check / quota protections outside repo; not visible in code.
- **Suspected:** Deployed Vercel environment may inject some platform headers, but repo config does not define them.
- **Suspected:** Admin dashboard/CRUD may have additional runtime issues when authenticated (blocked).

## Blocked Tests
1. **Authenticated admin login/logout flow** — BLOCKED (no `TEST_USERNAME`/`TEST_PASSWORD`, no credentials provided).
2. **Protected-route live redirect behavior in browser** — BLOCKED (browser tool disconnected; only HTTP shell/SPA response verified).
3. **Admin dashboard/analytics/pdf-activity/channels rendering with real Firestore data** — BLOCKED (no admin session/credentials).
4. **Channel CRUD (create/edit/hide/delete) live execution** — BLOCKED (no admin session; would mutate data).
5. **Firestore rule runtime verification (admin vs non-admin reads/writes)** — BLOCKED (no test identities/tokens; rules reviewed statically only).
6. **AdminIngest staging-auth flow** — BLOCKED and also code-broken/unrouted (missing exports).

## Recommendations (Prioritized)
1. **Fix AG2-001 immediately** (`cred.user` -> `credential.user`) and add automated auth-flow test.
2. **Fix AG2-002** by correcting `bySubject`/`byYear` destructuring in `AdminPdfActivity.jsx`.
3. **Add hosting security headers/CSP** in `vercel.json` (or platform config) with Firebase/GA/fonts allowlist.
4. **Harden analytics ingestion** with App Check/rate limiting/quota monitoring to reduce event-spam risk.
5. **Remove or quarantine dead admin files** (`AdminAlerts.jsx`, `AdminScrape.jsx`, empty `AdminLayout.jsx`, `AdminDashboard.original.jsx`, unrouted broken `AdminIngest.jsx`) or complete them behind explicit routes/tests.
6. **Add explicit admin metadata handling** in `meta.js/seo.js` for `/admin/*` (noindex,nofollow).
7. **Add `storage.rules`** (deny by default) if Firebase project uses/ may use Storage.
8. **Re-run this audit with browser connected and authorized admin test credentials** to validate real UI guard behavior, CRUD, and error states.

## Evidence Notes
- Local HTTP check: `GET http://localhost:5173/admin/login` => 200 SPA shell. `GET http://127.0.0.1:5173/admin/login` failed to connect; `netstat` showed listener on `[::1]:5173`.
- Browser tool evidence: `browser.disconnected` on `tools.browser.tabs.list()`.
- Static evidence references: `src/lib/adminAuth.js:52`, `src/pages/admin/AdminPdfActivity.jsx:128,153`, `firestore.rules`, `vercel.json`, `src/App.jsx`, `src/pages/admin/AdminApp.jsx`, `src/components/admin/RequireAdmin.jsx`.
- No secrets were printed; bundle scan reported pattern presence only.
