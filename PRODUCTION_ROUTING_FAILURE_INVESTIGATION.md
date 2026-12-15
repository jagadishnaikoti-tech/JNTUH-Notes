# PRODUCTION_ROUTING_FAILURE_INVESTIGATION.md

## Date
2026-12-15

## Scope
Investigation of why production still returns HTTP 404 for:
- `/signin`
- `/signup`
- `/forgot-password`
- `/account`
- `/admin`
- `/admin/login`
- `/admin/dashboard`

(Reported after "fix implemented + build passed + deployment".)

## 1) Confirmed current Git / deployment state

**Local workspace**
- Branch: `main`
- Latest local commit (HEAD): `579619ea6fefac0ce19b6bfefec22082bda5536e` (`579619e Fix production CSP and externalize inline scripts`)
- `origin/main` points to the same commit (`git diff origin/main..HEAD` empty).
- Working tree is **dirty** (routing fix not committed):

```text
 M scripts/gen-seo.mjs
 M src/lib/meta.js
 M src/lib/seo.js
?? ROUTE_404_FIX_REPORT.md
?? ROUTE_404_INVESTIGATION_REPORT.md
?? ROUTE_404_VERIFICATION_REPORT.md
```

**What commit 579619e actually contains**
- `index.html`
- `public/gtag-init.js`
- `public/theme-init.js`
- `vercel.json`

It does **not** contain the routing fix changes to:
- `scripts/gen-seo.mjs`
- `src/lib/meta.js`
- `src/lib/seo.js`

**Deployment mismatch (confirmed)**
- The routing fix exists only in the local uncommitted working tree.
- The latest pushed/deployable commit on `origin/main` (`579619e`) does not include the routing fix.
- Therefore any Vercel production deployment built from `origin/main`/`579619e` does **not** include the routing fix.

## 2) Vercel configuration findings

**`vercel.json` (repo root, committed)**
- `cleanUrls: true`
- Security headers present (CSP etc.)
- Rewrite present: `/(.*) -> /index.html`
- No `buildCommand`, no `outputDirectory`, no `framework` override, no `routes` override.

**Package scripts (`package.json`)**
- `build`: `vite build && node scripts/gen-seo.mjs`
- `seo`: `node scripts/gen-seo.mjs`

**Interpretation**
- Vercel (Vite project default) will build from source and publish `dist` unless dashboard overrides exist.
- `dist/` is gitignored (`.gitignore` contains `dist`), so Vercel cannot use committed dist artifacts; it must generate them during build.
- No evidence in repo config points to wrong output directory. The repo config is consistent.

**Unverifiable from local workspace (dashboard-only)**
- Vercel project root / framework preset / build-command overrides in dashboard
- Which exact commit SHA the latest production deployment used
- Whether production auto-deploy is connected to `origin/main` for this repo

## 3) Build artifact findings

### A. Current local working tree (includes uncommitted routing fix) — clean build
Commands:
```bash
Remove-Item -Recurse -Force dist
npm run build
```

Result:
- Build passed.
- `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

Required files exist in local `dist`:
- `dist/signin.html` OK
- `dist/signup.html` OK
- `dist/forgot-password.html` OK
- `dist/account.html` OK
- `dist/admin.html` OK
- `dist/admin/login.html` OK
- `dist/admin/dashboard.html` OK
- `dist/404.html` OK

### B. Committed/deployed source (`HEAD` = `579619e`) generator state
`git show HEAD:scripts/gen-seo.mjs` contains **no** `signin/signup/forgot-password/account/admin/404.html` routing logic.  
This means a Vercel build from `579619e` would **not** generate those prerendered files.

## 4) Actual root cause of continuing production 404

**Primary root cause:** the routing fix was not committed/pushed, so production was deployed (or remains) from a commit that does not contain the fix.

**Mechanism on production (unchanged from previous investigation, still valid):**
1. Vercel builds source from deployed commit (`579619e`) using `npm run build` (`vite build && node scripts/gen-seo.mjs`).
2. That committed `gen-seo.mjs` does not generate signin/signup/forgot-password/account/admin prerendered HTML files or `404.html`.
3. Deployed `dist` therefore lacks those files.
4. `vercel.json` has `cleanUrls: true`; Vercel filesystem/clean-URL resolution looks for matching HTML files for `/signin`, `/admin/login`, etc.
5. No matching file exists in deployed output, and the SPA rewrite fallback does not rescue the clean-URL miss in this setup.
6. Vercel returns `404 NOT_FOUND` (`X-Vercel-Error: NOT_FOUND`) before React Router loads.

This is why all 7 tested URLs still return 404 in production despite the local fix/build reports.

## 5) Exact minimal fix recommended

1. **Commit the actual routing fix files** (minimal set):
   - `scripts/gen-seo.mjs`
   - `src/lib/meta.js`
   - `src/lib/seo.js`

   (Reports are optional; not required for runtime/deploy.)

2. **Push to the production-connected branch** (`origin/main`):
   ```bash
   git add scripts/gen-seo.mjs src/lib/meta.js src/lib/seo.js
   git commit -m "Fix direct-route 404s by prerendering auth/admin routes and adding SPA 404 fallback"
   git push origin main
   ```

3. **Confirm Vercel deploys that new commit** (production). In Vercel dashboard, verify deployment SHA matches the pushed commit.

4. **After deploy, re-test live URLs** (required before claiming success):
   - `/signin`, `/signup`, `/forgot-password`, `/account`
   - `/admin`, `/admin/login`, `/admin/dashboard`
   - plus regressions `/`, `/years`, `/year/1`, `/sitemaps`, `/questions/guaranteed`, `/questions/short`

## 6) Risks / affected routes

- **Risk if not committed:** production remains broken for all non-prerendered SPA routes.
- **Affected now (prod):** all routes without prerendered files in deployed build, including the 7 reported and also admin subroutes (`/admin/analytics`, `/admin/pdf-activity`, `/admin/channels`), unknown SPA paths (currently Vercel plain 404), and any other real route not prerendered by deployed gen-seo.
- **Not affected:** routes with prerendered files in deployed build (home, years, year pages, subjects, code/search/privacy/terms/sitemaps, guaranteed/short questions).
- **No UI/auth/Firestore rule changes required.**

## Status
- Investigation: **COMPLETE**
- Production fix deployed: **NO** (fix is local/uncommitted)
- Production verification: **NOT PASSED** (live 404s still reported; deployment/push mismatch confirmed)