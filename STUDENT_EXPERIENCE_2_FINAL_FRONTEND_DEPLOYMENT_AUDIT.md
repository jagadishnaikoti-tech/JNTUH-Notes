# Student Experience 2.0 — Final Frontend Deployment Audit

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only final frontend deployment audit. Application source files were not modified. Nothing was staged, committed, pushed, or deployed.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**`origin/main`:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Canonical production site:** `https://jntuh-notes.vercel.app`  
**Production Firebase project:** `jntuh-notes-6ef74`  
**Local production preview used for guest checks:** `http://127.0.0.1:4173`

This audit checks whether the locally implemented Student Experience 2.0 frontend is ready to be released to production. Firestore production rules are already deployed and were previously verified. This pass did not redeploy rules, did not open the Vercel dashboard, and did not re-run signed-in production journeys.

Reference reports:

- `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_PRODUCTION_FIRESTORE_DEPLOYMENT_REPORT.md`
- `STUDENT_EXPERIENCE_2_GIT_RELEASE_SCOPE_REPORT.md`

---

## 1. Executive summary

The local Student Experience 2.0 frontend is implemented, builds, and protects the student routes. The production bundle from this working tree points at `jntuh-notes-6ef74`. Emulator hosts and the demo project identifier are absent from `dist/`. Guest visits to the five student routes redirect to `/signin?next=...` on the local production preview.

The frontend is **not** on `origin/main`. HEAD `src/App.jsx` does not contain the student routes. The live production site still returns HTTP 404 for `/dashboard`, `/notes`, `/exams`, `/practice`, and `/practice/session/test-session`. The working tree is dirty and mixed with unrelated reports and screenshots. Nothing is staged.

### Final verdict: **READY WITH BLOCKERS**

The local frontend artifact is technically sound enough to release after the remaining release-state blockers are cleared. It is not ready for an immediate production frontend deployment from the current git and Vercel state.

---

## 2. Student Experience implementation review

The working-tree student surface is present and wired into the public app shell.

| File | Role | Git state |
| --- | --- | --- |
| `src/App.jsx` | Registers the five protected student routes | Modified |
| `src/main.jsx` | Imports `src/styles/student.css` | Modified |
| `src/pages/Dashboard.jsx` | Learning dashboard | Untracked |
| `src/pages/Notes.jsx` | Personal notes | Untracked |
| `src/pages/Exams.jsx` | Exam timetable | Untracked |
| `src/pages/Practice.jsx` | Practice Arena | Untracked |
| `src/pages/PracticeSession.jsx` | Practice session by `sessionId` | Untracked |
| `src/components/ProtectedRoute.jsx` | Existing auth guard, reused | Tracked, unmodified |
| `src/components/StudentActivityTracker.jsx` | Signed-in activity recording | Untracked |
| `src/context/BookmarksContext.jsx` | Bookmark state | Untracked |
| `src/components/BookmarkButton.jsx` | Bookmark control | Untracked |
| `src/lib/studentDb.js` and related `student*.js` modules | Owner-scoped Firestore helpers | Untracked |
| `src/lib/useStudentDashboard.js` | Dashboard data hook | Untracked |
| `src/lib/practiceTimer.js` | Practice timer helpers | Untracked |
| `src/lib/pyqCatalog.js` | PYQ catalog | Untracked |
| `src/styles/student.css` | Student page styles | Untracked |
| `src/lib/firebase.js` | Production Firebase bootstrap and E2E emulator gates | Modified |
| `src/components/Sidebar.jsx` | Signed-in student navigation | Modified |
| `src/components/AuthNav.jsx` | Signed-in student links | Modified |
| `src/pages/Account.jsx` | Account links into student routes | Modified |
| `src/lib/seo.js`, `src/lib/meta.js`, `scripts/gen-seo.mjs`, `public/robots.txt` | Student route metadata, prerender, crawl rules | Modified |

Supporting observations:

- Student pages import existing components and the new student data modules. `npm run build` transformed 1697 modules, so those imports resolved for the production graph.
- `src/lib/studentDb.js` resolves the signed-in Firebase Auth uid itself and writes only under `users/{uid}/...`.
- `src/components/PdfViewer.jsx` now imports `BookmarkButton`. That modified file must ship with the untracked bookmark files.
- `src/lib/ingest.js` still imports missing `getStagingApp` from `src/lib/firebase.js`. `AdminApp.jsx` does not mount `AdminIngest`, so this missing export did not break the production build. It remains a latent admin-ingest defect, outside the student route graph.
- Local authenticated QA was already recorded as passed in `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`. This audit did not repeat signed-in journeys.

---

## 3. Routes

Working-tree `src/App.jsx` registers all required student routes behind `ProtectedRoute`:

| Route | Component | Local preview HTTP | Guest result after auth resolved |
| --- | --- | --- | --- |
| `/dashboard` | `Dashboard` | 200 | `/signin?next=%2Fdashboard` |
| `/notes` | `Notes` | 200 | `/signin?next=%2Fnotes` |
| `/exams` | `Exams` | 200 | `/signin?next=%2Fexams` |
| `/practice` | `Practice` | 200 | `/signin?next=%2Fpractice` |
| `/practice/session/:sessionId` | `PracticeSession` | 200 for `/practice/session/test-session` | `/signin?next=%2Fpractice%2Fsession%2Ftest-session` |

Navigation surfaces in the working tree:

- Sidebar shows My learning, Personal notes, Exam timetable, and Practice Arena only when `isAuthenticated`.
- `AuthNav` and `Account` link to the same four student destinations.
- Guest homepage preview showed **Sign in** and did not show the student sidebar links.

SEO and crawl handling in the local production build:

- `dist/dashboard/index.html`, `dist/notes/index.html`, `dist/exams/index.html`, and `dist/practice/index.html` exist.
- Those documents use `noindex, follow`.
- Student paths are excluded from `dist/sitemap.xml`.
- `dist/robots.txt` disallows `/dashboard`, `/notes`, `/exams`, and `/practice`.
- `/practice/session/:sessionId` has no dedicated prerendered HTML. Direct access depends on the SPA shell.

HEAD / `origin/main` does **not** contain these student routes. `git show HEAD:src/App.jsx` has no `path="/dashboard"`, `path="/notes"`, `path="/exams"`, or `path="/practice"`. HEAD `scripts/gen-seo.mjs` still prerenders `/admin/dashboard` only.

---

## 4. Authentication guards and guest redirects

`ProtectedRoute` waits while `status === "loading"` and shows `Loading your account…`. Unauthenticated visitors are sent to `/signin?next=` plus the encoded original path and query. `SignIn` restores the destination through `safeNext()`, which accepts only same-origin absolute paths.

Local production preview checks on `http://127.0.0.1:4173`:

| Requested URL | Observed after auth resolved |
| --- | --- |
| `/dashboard` | `/signin?next=%2Fdashboard` |
| `/notes` | `/signin?next=%2Fnotes` |
| `/exams` | `/signin?next=%2Fexams` |
| `/practice` | `/signin?next=%2Fpractice` |
| `/practice/session/test-session` | `/signin?next=%2Fpractice%2Fsession%2Ftest-session` |

The sign-in page rendered email/password fields and Continue with Google. The built app chunk contains `signin?next=`.

These client guards are UX guards. Real data protection remains Firebase Authentication plus the already published owner-only Firestore rules.

---

## 5. Firebase production configuration

`src/lib/firebase.js` reads the public web config from `VITE_FIREBASE_*`. The client refuses to start Firebase unless `apiKey`, `projectId`, and `appId` are present.

| Source | Project | Auth domain | Tracked? |
| --- | --- | --- | --- |
| `.env.local` | `jntuh-notes-6ef74` | `jntuh-notes-6ef74.firebaseapp.com` | No. Ignored by `*.local` |
| `.env.e2e.local` | `demo-jntuh-notes` | `demo-jntuh-notes.firebaseapp.com` | No. Ignored by `*.local` |
| `.env.example` | placeholder `your-project-id` | placeholder | Yes. Placeholders only |

The local production build used gitignored `.env.local`. The built app chunk `dist/assets/index-QWo9LHhR.js` contains `jntuh-notes-6ef74` and `jntuh-notes-6ef74.firebaseapp.com`.

Live production already serves the current site with CSP `frame-src` allowing `https://jntuh-notes-6ef74.firebaseapp.com`. That confirms the currently deployed frontend targets the production Firebase project. It does not prove the Vercel dashboard values were re-opened in this audit.

Local adopted `firestore.rules` SHA-256 remains `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`, matching the previously published candidate hash. This frontend audit did not re-query the live Rules API.

---

## 6. Emulator restriction and production-bundle leak check

Emulator connection is gated in `src/lib/firebase.js`:

- `import.meta.env.DEV` must be true
- `import.meta.env.MODE` must be `e2e`
- `projectId` must be `demo-jntuh-notes`
- `projectId` must not be `jntuh-notes-6ef74`

A production `vite build` sets `DEV` false, so the emulator branch is eligible for dead-code elimination.

`dist/` scan results:

| Needle | Result |
| --- | --- |
| `demo-jntuh-notes` | Absent |
| `127.0.0.1:9099` | Absent |
| `127.0.0.1:8080` | Absent |
| `http://127.0.0.1` | Absent |
| `__jntuhFirebaseEmulators` | Absent |
| `jntuh-notes-staging` | Absent |
| `shouldUseLocalFirebaseEmulators` | Absent from the app chunk |
| `jntuh-notes-6ef74` | Present in `dist/assets/index-QWo9LHhR.js` |
| `connectAuthEmulator` | Present only in Firebase SDK chunk `dist/assets/index.esm-Diu-lHiV.js` |
| `connectFirestoreEmulator` | Present only in Firebase SDK chunk `dist/assets/index.esm-C-2wN0OB.js` |

The SDK method names are Firebase library internals. The application chunk does not call them and does not contain the emulator hosts. Local preview `window.__jntuhFirebaseEmulators` was `null`.

Demo identifiers remain in e2e, collector, and emulator scripts. Those files are not part of the production Vite entry.

---

## 7. `npm run build`

Command: `npm run build`  
Working directory: repository root  
Exit code: `0`

Vite output:

```
vite v5.4.21 building for production...
✓ 1697 modules transformed.
✓ built in 9.72s
gen-seo: wrote 81 route documents, sitemap.xml (66 URLs), and 404.html fallback.
```

Notable artifacts:

| Asset | Size |
| --- | --- |
| `dist/index.html` | 5.77 kB |
| `dist/assets/index-QWo9LHhR.js` | 222.76 kB |
| `dist/assets/index-U6Jq_8Ht.css` | 93.56 kB |
| `dist/assets/vendor-Dw-yel1g.js` | 204.79 kB |
| `dist/assets/resources-CTtF88xw.js` | 299.52 kB |

npm also printed: `Unknown env config "devdir". This will stop working in the next major version of npm.` That warning did not fail the build.

The built CSS contains `dash-page`, `dash-hero`, `dash-grid`, and `dash-card`. `dist/` is gitignored.

---

## 8. `git diff --check`

Command: `git diff --check`  
Exit code: `0`

Git printed LF/CRLF warnings for several working-copy files, including `firestore.rules`, `src/main.jsx`, `src/components/Sidebar.jsx`, and `src/pages/Account.jsx`. No conflict markers or whitespace-error failures were reported.

Nothing was staged. `git add -A` was not used.

---

## 9. Vercel configuration and SPA rewrites

`vercel.json` is unchanged from HEAD. It sets:

- `cleanUrls: true`
- security headers, including a CSP that allows the production Firebase Auth, Firestore, and Google endpoints
- rewrite `/(.*) -> /index.html`

That rewrite is the correct SPA fallback for client routes. The current production build also writes prerendered HTML for known routes and `404.html` as an app-shell fallback for unmatched URLs. `scripts/gen-seo.mjs` documents that Vercel serves `404.html` when no file matches, and that document still boots the React app.

Live production checks on 2026-12-19:

| URL | HTTP status | Notes |
| --- | --- | --- |
| `/` | 200 | Current production homepage |
| `/signin` | 200 | Prerendered on the current deploy |
| `/account` | 200 | Prerendered; guest UI is Sign in |
| `/admin/login` | 200 | Prerendered |
| `/dashboard` | 404 | Serves current `404.html` app shell |
| `/notes` | 404 | Same 404 shell |
| `/exams` | 404 | Same 404 shell |
| `/practice` | 404 | Same 404 shell |
| `/practice/session/test-session` | 404 | Same 404 shell |
| unmatched audit path | 404 | Same 404 shell |

The live 404 documents still load the currently deployed bundle `index-b6tciEQ7.js`, not the local Student Experience bundle `index-QWo9LHhR.js`. Live student URLs therefore cannot render the local student pages.

After a successful frontend release, `/dashboard`, `/notes`, `/exams`, and `/practice` should become 200 because the local build now prerenders those documents. `/practice/session/:sessionId` will still have no dedicated HTML file. On the current Vercel hosting pattern, that URL would receive `404.html` with HTTP 404 while the SPA boots. Client-side navigation from `/practice` can still open a session. Direct refresh of a session URL depends on the 404 app shell. This is an existing hosting behavior, not a missing local React route.

The Vercel dashboard, production branch setting, build-command override, and production `VITE_FIREBASE_*` values were not opened.

---

## 10. Console errors, missing imports, broken routes, and missing assets

Local production preview of the new build:

- `/`, `/dashboard`, `/notes`, `/exams`, `/practice`, `/practice/session/test-session`, `/signin`, favicon, OG image, app JS, and app CSS all returned HTTP 200.
- Homepage rendered the public study UI, Sign in, and no Vite error overlay.
- Guest student routes redirected as listed above.
- `window.__jntuhFirebaseEmulators` was unset.
- Required public assets exist in `dist/`: favicon files, `apple-touch-icon.png`, `og-image.png`, `theme-init.js`, `gtag-init.js`, `site.webmanifest`.
- `index.html` local script and stylesheet references resolve to files in `dist/`.
- Student page imports resolved during the production build.

No missing student asset or broken local student route was found on the production preview. This pass did not keep a full browser console transcript for every navigation. Homepage inspection found a rendered app, loaded local CSS/JS, and no error overlay.

Live production student routes remain unavailable because the Student Experience frontend is not deployed.

---

## 11. Environment variables and committed secrets

| Check | Result |
| --- | --- |
| Tracked env files | Only `.env.example` |
| `.env.local` | Present, gitignored, production project |
| `.env.e2e.local` | Present, gitignored, demo project |
| `serviceAccount*.json` / `*firebase-adminsdk*.json` | None found in the workspace; ignored by `.gitignore` |
| Tracked secret filenames | None matching `.env.local`, `.env.e2e`, service-account, or adminsdk names |
| Dist private-key scan | No `BEGIN PRIVATE KEY` in built JS |

`.env.example` documents that the Firebase web config is public and that Admin SDK keys must never be committed. The production web API key is expected to appear in a Vite client bundle. No Admin SDK private key was found in source-control candidates or in `dist/`.

Vercel production environment variables were not re-read in the dashboard. A later deploy must still bake production `VITE_FIREBASE_*` values for `jntuh-notes-6ef74`. `.env.local` is not a Vercel deploy artifact.

---

## 12. Git and release-state findings

| Item | Value |
| --- | --- |
| Branch | `main`, tracking `origin/main` |
| HEAD | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| Staged files | None |
| Student pages and student libraries | Untracked |
| Student route wiring | Uncommitted modifications in tracked files such as `src/App.jsx` and `src/main.jsx` |
| Unrelated untracked reports and screenshots | Present |
| Live student frontend | Not deployed |

A production frontend release cannot be made from the current `origin/main` commit. Shipping this work requires a later, separately authorized, scoped commit that includes the Student Experience source and excludes unrelated reports, emulator env files, `dist/`, and rule backup files. This audit did not create that commit.

---

## 13. Blockers

These items block an immediate **READY FOR FRONTEND DEPLOYMENT** verdict:

1. **Student Experience source is not on `origin/main`.** HEAD does not register `/dashboard`, `/notes`, `/exams`, `/practice`, or `/practice/session/:sessionId`. Vercel production currently builds the committed site, not the local working tree.
2. **The live production frontend does not serve the student routes.** `/dashboard`, `/notes`, `/exams`, `/practice`, and `/practice/session/test-session` currently return HTTP 404 from `https://jntuh-notes.vercel.app`.
3. **The working tree is dirty and mixed.** Unrelated untracked reports and screenshots are present. A release must be scoped. `git add -A` must not be used.
4. **Vercel production environment variables were not re-opened.** The local build used `.env.local` for `jntuh-notes-6ef74`. The dashboard values that a Vercel production build will bake were not confirmed in this audit.
5. **Production signed-in Student Experience journeys were not re-tested after the rules deploy.** Local authenticated QA passed earlier. This frontend audit verified guest redirects on the production preview only.

Non-blocking observations:

- `git diff --check` emitted CRLF warnings only.
- `src/lib/ingest.js` still references missing `getStagingApp`, but that module is outside the current production admin route graph and did not fail `npm run build`.
- Direct `/practice/session/:sessionId` requests on the current Vercel host receive the `404.html` app shell. After release, list routes will be prerendered; session deep links will still depend on that SPA fallback unless a later hosting change prerenders or rewrites them more specifically.
- Google OAuth was not re-tested in this audit.

---

## 14. What this audit did not do

- Did not modify application source, `vercel.json`, env files, or Firestore rules.
- Did not stage, commit, push, or deploy.
- Did not use `git add -A`.
- Did not open the Vercel dashboard.
- Did not sign in on production.
- Did not create production student accounts.
- Did not change Firebase project settings.

The local preview server started for guest checks on port `4173` was stopped after the checks. Existing local servers on other ports were left running.

---

## 15. Final verdict

### **READY WITH BLOCKERS**

The local Student Experience 2.0 frontend implements the required routes, guards guests correctly, builds for production against `jntuh-notes-6ef74`, and does not leak emulator hosts or the demo project into `dist/`. Firestore production rules are already published.

Frontend deployment is blocked until the Student Experience source is released through a scoped git change, Vercel production Firebase environment values are confirmed, the production frontend is deployed from that scoped release, and the live student routes plus signed-in journeys are verified on `https://jntuh-notes.vercel.app`.
