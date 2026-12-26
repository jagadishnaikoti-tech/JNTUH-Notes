# Student Experience 2.0 — Final Production Readiness Audit

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only audit. Source files, Firestore rules, Firebase settings, Vercel settings, git state, and production data were inspected. The only file created is this report.  
**Canonical production site:** `https://jntuh-notes.vercel.app`  
**Intended Firebase project:** `jntuh-notes-6ef74`

This audit did not commit, push, deploy Firestore rules, deploy to Vercel, or modify production data. Production signed-in journeys were not executed. No production test is recorded as passed.

---

## 1. Executive summary

Student Experience 2.0 exists in the local working tree and has local emulator evidence. It is not on the live production site.

Local evidence already recorded in earlier reports:

- Local email/password authentication on `http://127.0.0.1:5175` is fixed for Vite `--mode e2e`.
- Authenticated emulator suite: **31/31 PASS**.
- Firestore rules suite: **90/90 PASS**.
- Authenticated QA verdict: **PASS WITH LIMITATIONS**.
- Google OAuth was not completed through the Auth emulator.

Production evidence collected in this audit:

- Local `main` and `origin/main` both point to `862adf8962c5451c1c42ecedbeab54da1efda75c`.
- The working tree is dirty and mixed with unrelated reports and screenshots.
- Nothing is staged.
- Working-tree `firestore.rules` add owner student subcollections that committed HEAD rules do not contain.
- Firebase CLI currently targets `jntuh-notes-6ef74`.
- Live production `/dashboard`, `/notes`, and `/practice/session/...` currently return HTTP 404.
- Live production `robots.txt` still disallows only `/admin`.
- Live production JavaScript contains project `jntuh-notes-6ef74` and does not contain Student Experience UI strings such as `My learning`, `Personal notes`, or `Practice Arena`.
- Production signed-in Student Experience journeys have not been tested.
- Dedicated production test accounts were not confirmed.
- The live published Firestore ruleset was not re-read.
- The Vercel dashboard, production branch setting, and production environment variables were not opened.

### Final release verdict: **NOT READY**

Student Experience 2.0 cannot be released safely from the current state. The remaining work is operational and verification work: scope the release tree, publish the approved rules to `jntuh-notes-6ef74`, deploy the scoped frontend, then retest production authentication, Google OAuth, and signed-in student journeys with dedicated test accounts.

---

## 2. Git working-tree status

| Item | Value |
| --- | --- |
| Branch | `main` |
| Tracking | `main...origin/main` |
| HEAD | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| HEAD subject | `Update brand and branch labels to include AIDS` |
| Local `origin/main` | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| Remote `origin/main` from `git ls-remote` | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| Remote URL | `https://github.com/jagadishnaikoti-tech/JNTUH-Notes.git` |
| Staged files | None |
| Modified tracked files | 18 |
| Tracked diff | 652 insertions, 17 deletions |
| Untracked paths at inspection time | 145, including screenshot files |
| Working tree | Dirty |
| This audit | No `git add`, commit, push, reset, stash, or discard |

`git fetch` was not run. Remote `origin/main` was confirmed with the read-only command `git ls-remote origin refs/heads/main`.

`git diff --check HEAD` produced only existing LF/CRLF warnings. No conflict markers were reported.

### Modified tracked files

All 18 currently modified tracked files belong to Student Experience 2.0 or the local emulator bootstrap required by that work.

| Status | File | Role |
| --- | --- | --- |
| `M` | `e2e/harness-main.jsx` | Local admin e2e harness now uses the shared emulator bootstrap |
| `M` | `firestore.rules` | Owner student subcollections and field validation |
| `M` | `public/robots.txt` | Disallow `/dashboard`, `/notes`, `/exams`, `/practice` |
| `M` | `scripts/gen-seo.mjs` | Prerender student routes and keep them out of the sitemap |
| `M` | `src/App.jsx` | Protected student routes, bookmarks provider, activity tracker |
| `M` | `src/components/AuthNav.jsx` | Signed-in student links |
| `M` | `src/components/DocumentCard.jsx` | Save PDF control and catalog context |
| `M` | `src/components/FileTree.jsx` | Pass `groupId` / `folderId` into document cards |
| `M` | `src/components/PdfViewer.jsx` | Save PDF in preview |
| `M` | `src/components/Sidebar.jsx` | Signed-in student navigation |
| `M` | `src/lib/firebase.js` | E2E-only emulator connection; production DCE gates |
| `M` | `src/lib/meta.js` | Student route metadata |
| `M` | `src/lib/seo.js` | Student titles, breadcrumbs, `noindex` |
| `M` | `src/main.jsx` | Import `src/styles/student.css` |
| `M` | `src/pages/Account.jsx` | Links to student pages |
| `M` | `src/pages/QuestionsPage.jsx` | Save PDF on question sets |
| `M` | `src/pages/SearchPage.jsx` | Save PDF and search-open activity marker |
| `M` | `src/pages/SubjectPage.jsx` | Preview catalog context for bookmarks |

Unchanged in the working tree: `vercel.json`, `package.json`, `.env.example`, `firebase.json`, `.firebaserc`, `firestore.indexes.json`, `firebase.staging.json`.

### Untracked Student Experience source and local QA files

- `e2e/student-qa.html`
- `e2e/student-qa-main.jsx`
- `scripts/seed-student-emulator.mjs`
- `scripts/test-student-data-rules.mjs`
- `scripts/verify-student-emulator-qa.mjs`
- `src/components/BookmarkButton.jsx`
- `src/components/StudentActivityTracker.jsx`
- `src/context/BookmarksContext.jsx`
- `src/lib/practiceTimer.js`
- `src/lib/pyqCatalog.js`
- `src/lib/studentActivity.js`
- `src/lib/studentBookmarks.js`
- `src/lib/studentCatalog.js`
- `src/lib/studentData.js`
- `src/lib/studentDb.js`
- `src/lib/studentExams.js`
- `src/lib/studentNotes.js`
- `src/lib/studentPractice.js`
- `src/lib/studentPreferences.js`
- `src/lib/studentProgress.js`
- `src/lib/studentTime.js`
- `src/lib/useStudentDashboard.js`
- `src/pages/Dashboard.jsx`
- `src/pages/Exams.jsx`
- `src/pages/Notes.jsx`
- `src/pages/Practice.jsx`
- `src/pages/PracticeSession.jsx`
- `src/styles/student.css`

### Untracked Student Experience reports

These are related documentation. They are optional for the Vercel runtime artifact.

- `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`
- `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`
- `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`
- `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`
- `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_FINAL_PRODUCTION_READINESS_AUDIT.md`

### Git-ignored local files

| File | Status |
| --- | --- |
| `.env.local` | Ignored by `*.local`. Names production project `jntuh-notes-6ef74`. |
| `.env.e2e.local` | Ignored by `*.local`. Names demo project `demo-jntuh-notes`. |
| `dist/` | Ignored. Local build artifact from earlier today. Live Vercel currently serves a different asset, `index-b6tciEQ7.js`. |

---

## 3. Exact list of files to include in the release

A scoped commit, when later approved, should include only Student Experience files. Do not use `git add -A`.

### 3.1 Required application, rules, and SEO files

Modified tracked:

1. `firestore.rules`
2. `public/robots.txt`
3. `scripts/gen-seo.mjs`
4. `src/App.jsx`
5. `src/components/AuthNav.jsx`
6. `src/components/DocumentCard.jsx`
7. `src/components/FileTree.jsx`
8. `src/components/PdfViewer.jsx`
9. `src/components/Sidebar.jsx`
10. `src/lib/firebase.js`
11. `src/lib/meta.js`
12. `src/lib/seo.js`
13. `src/main.jsx`
14. `src/pages/Account.jsx`
15. `src/pages/QuestionsPage.jsx`
16. `src/pages/SearchPage.jsx`
17. `src/pages/SubjectPage.jsx`

Untracked source and styles:

18. `src/components/BookmarkButton.jsx`
19. `src/components/StudentActivityTracker.jsx`
20. `src/context/BookmarksContext.jsx`
21. `src/lib/practiceTimer.js`
22. `src/lib/pyqCatalog.js`
23. `src/lib/studentActivity.js`
24. `src/lib/studentBookmarks.js`
25. `src/lib/studentCatalog.js`
26. `src/lib/studentData.js`
27. `src/lib/studentDb.js`
28. `src/lib/studentExams.js`
29. `src/lib/studentNotes.js`
30. `src/lib/studentPractice.js`
31. `src/lib/studentPreferences.js`
32. `src/lib/studentProgress.js`
33. `src/lib/studentTime.js`
34. `src/lib/useStudentDashboard.js`
35. `src/pages/Dashboard.jsx`
36. `src/pages/Exams.jsx`
37. `src/pages/Notes.jsx`
38. `src/pages/Practice.jsx`
39. `src/pages/PracticeSession.jsx`
40. `src/styles/student.css`

### 3.2 Local QA files that belong with the Student Experience release

These files support emulator testing. They are not Vercel runtime pages. Include them in the repository release if the release owner wants the local QA workflow preserved.

41. `e2e/harness-main.jsx`
42. `e2e/student-qa.html`
43. `e2e/student-qa-main.jsx`
44. `scripts/seed-student-emulator.mjs`
45. `scripts/test-student-data-rules.mjs`
46. `scripts/verify-student-emulator-qa.mjs`

### 3.3 Optional documentation

Student Experience reports listed in section 2 may be committed later if the release owner wants the audit trail in git. They are optional for the production deploy.

### 3.4 Files that must stay out of git

- `.env.local`
- `.env.e2e.local`
- `dist/`
- `node_modules/`
- service-account JSON files

---

## 4. Exact list of unrelated files to exclude

Leave every path below untracked. These files are unrelated to Student Experience 2.0.

### Reports

- `DARK_LIGHT_MODE_AUDIT.md`
- `DARK_LIGHT_MODE_FINAL_REVIEW.md`
- `DARK_LIGHT_MODE_FIX_REPORT.md`
- `DARK_LIGHT_MODE_PHASE_4_REPORT.md`
- `DARK_LIGHT_MODE_PRODUCTION_QA.md`
- `DARK_LIGHT_MODE_TEST_REPORT.md`
- `DARK_LIGHT_MODE_VISUAL_QA_REPORT.md`
- `GOOGLE_AUTH_ERROR_DIAGNOSIS.md`
- `GOOGLE_AUTH_FINAL_REVIEW.md`
- `GOOGLE_AUTH_PHASE_10_DEPLOYMENT_STATUS.md`
- `GOOGLE_AUTH_PHASE_12_CSP_FIX_REPORT.md`
- `GOOGLE_AUTH_PHASE_14_DEPLOYMENT_REPORT.md`
- `GOOGLE_AUTH_PHASE_1_AUDIT.md`
- `GOOGLE_AUTH_PHASE_3_1_REVIEW.md`
- `GOOGLE_AUTH_PHASE_3_REPORT.md`
- `GOOGLE_AUTH_PHASE_4_TEST_REPORT.md`
- `GOOGLE_AUTH_PHASE_7_REPORT.md`
- `GOOGLE_AUTH_PHASE_8_FINAL_GIT_REVIEW.md`
- `GOOGLE_AUTH_PRODUCTION_DIAGNOSIS.md`
- `MOBILE_HEADER_FIX_REPORT.md`
- `MOBILE_HERO_IMAGE_SEARCH_FIX_REPORT.md`
- `MOBILE_OVERFLOW_FIX_REPORT.md`
- `MOBILE_VERTICAL_GAP_FIX_REPORT.md`
- `MOBILE_VERTICAL_GAP_INVESTIGATION.md`
- `PDF_DOWNLOAD_AUTH_PHASE_1_AUDIT.md`
- `PDF_DOWNLOAD_AUTH_PHASE_2_REPORT.md`
- `PDF_DOWNLOAD_AUTH_PHASE_3_QA_REPORT.md`
- `PDF_DOWNLOAD_AUTH_PHASE_4_FINAL_REVIEW.md`
- `PDF_DOWNLOAD_AUTH_PHASE_7_DEPLOYMENT_REPORT.md`
- `PDF_PREVIEW_PHASE_1_AUDIT.md`
- `PDF_PREVIEW_PHASE_2_REPORT.md`
- `PDF_PREVIEW_PHASE_3_QA_REPORT.md`
- `PDF_PREVIEW_PHASE_4_FINAL_REVIEW.md`
- `PDF_PREVIEW_PHASE_7_DEPLOYMENT_REPORT.md`
- `PDF_PREVIEW_PHASE_8_PRODUCTION_QA.md`
- `RESPONSIVE_REMAINING_BUGS.md`
- `RESPONSIVE_UI_AUDIT_REPORT.md`
- `RESPONSIVE_UI_FIX_REPORT.md`
- `RESPONSIVE_UI_TEST_REPORT.md`
- `RESPONSIVE_VISUAL_QA_REPORT.md`

### Screenshot directories

- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/`
- `PDF_PREVIEW_PHASE_2_SCREENSHOTS/`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/`
- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/`
- `theme-test-screenshots/`

No unrelated tracked source file is currently modified.

---

## 5. Firestore rules differences

### 5.1 Comparison basis

| Source | What it represents |
| --- | --- |
| `git show HEAD:firestore.rules` | Last committed repository contract for production |
| Working-tree `firestore.rules` | Local Student Experience rules used by the emulator |
| Live Firebase console ruleset | **Not re-read in this audit** |

Committed HEAD `users/{uid}` rules:

```
match /users/{uid} {
  allow read: if isSignedIn() && request.auth.uid == uid;
  allow write: if isAdmin();
}
```

That committed file has no student subcollection matches. Until working-tree rules are published, production Firestore denies the new student collections by default.

The working-tree diff on `firestore.rules` is **+306 lines**.

### 5.2 What stays the same

Working-tree rules keep the existing contracts for:

- `analyticsEvents/{eventId}`
- `analyticsDaily/{date}`
- `channels/{channelId}`
- `settings/public`
- parent `users/{uid}` owner read and admin write
- default deny for unmatched paths

Parent profile authorization is unchanged in substance. Working-tree parent reads use `isOwner(uid)`, which is `isSignedIn() && request.auth.uid == uid`. Parent writes remain admin-only.

### 5.3 What the working tree adds

New helpers: `isOwner`, `isNonEmptyString`, `isResourceId`, `isSafeDocId`, `optionalString`, `optionalResourceId`, `optionalYearId`, `isCreateTimestamp`, `unchanged`.

New owner subcollections under `users/{uid}`:

| Path | Access |
| --- | --- |
| `preferences/academic` | Owner read/create/update/delete of the `academic` document only |
| `bookmarks/{bookmarkId}` | Owner read/create/update/delete; bookmark id must equal `fileId` |
| `notes/{noteId}` | Owner read/create/update/delete; writes require a safe note id |
| `exams/{examId}` | Owner read/create/update/delete; `timeZone` must be `Asia/Kolkata` |
| `progress/{progressId}` | Owner read/create/update/delete; progress id must equal `fileId` |
| `practiceSessions/{sessionId}` | Owner read/create/update/delete; `fileId`, `mode`, and `startedAt` stay immutable |
| `activity/{activityId}` | Owner read/create/update/delete; activity id must equal `fileId` |

Admin claims do not open these student paths. `createdAt` must equal `request.time` on create and must remain unchanged on update.

### 5.4 Residual rule notes

These remain from the earlier release-readiness audit. They are validation gaps, not owner-isolation failures.

- Practice create does not require `status == "in-progress"` or `plannedDurationSec`.
- `selfScore` / `selfScoreMax` may be numeric or null.

### 5.5 Intended production rules file

- `firebase.json` deploys `firestore.rules` and `firestore.indexes.json`.
- `firebase.e2e.json` also points the emulator at `firestore.rules`.
- `package.json` script `deploy:rules` runs `firebase deploy --only firestore:rules,firestore:indexes`.
- That script has no `--project` flag. It depends on the active CLI project and `.firebaserc`.
- `.firebaserc` production alias is `jntuh-notes-6ef74`.
- `firebase.staging.json` deploys `firestore.staging.rules` for collector staging. That file must stay off the student app.

`firestore.indexes.json` is empty. Live production indexes listed by `firebase firestore:indexes --project jntuh-notes-6ef74` are also empty. Current student lists sort on the client.

---

## 6. Production Firebase configuration assessment

| Check | Result |
| --- | --- |
| Intended project | `jntuh-notes-6ef74` |
| `.firebaserc` production alias | `jntuh-notes-6ef74` |
| Active Firebase CLI project from `firebase use` | `jntuh-notes-6ef74` |
| Local `.env.local` project | `jntuh-notes-6ef74` |
| Local `.env.e2e.local` project | `demo-jntuh-notes` |
| Live production JS project string | `jntuh-notes-6ef74` present |
| Live production JS demo project | Absent |
| Live production JS Auth emulator host | Absent |
| Emulator connection gates | Vite `DEV`, mode `e2e`, demo project `demo-jntuh-notes`, and project is not `jntuh-notes-6ef74` |
| Production build emulator isolation | Previously recorded PASS in `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`. This audit did not rebuild. |
| Live published ruleset | Not re-read |
| Firebase Auth authorized domains | Not re-opened in the console |
| Vercel `VITE_FIREBASE_*` values | Not re-opened in the Vercel dashboard |

Assessment:

- The repository and local production env files name the intended project `jntuh-notes-6ef74`.
- Live public HTML/JS currently talks to that same project.
- Local emulator QA remains isolated only when Vite is started with `--mode e2e` and `.env.e2e.local`.
- Default local Vite still follows `.env.local` and production Firebase. Signed-in student write testing on ports `5173` / `5174` would touch production data.
- Rules publish must confirm `firebase use` / `--project jntuh-notes-6ef74` before any deploy command is approved.
- `npm run deploy:rules` is the existing production script, and it must not be run from this audit.

This audit did not change Firebase configuration.

---

## 7. Vercel deployment assessment

| Item | Finding |
| --- | --- |
| Hosting config | `vercel.json`, unchanged in the working tree |
| SPA rewrite | `/(.*) -> /index.html` |
| `cleanUrls` | `true` |
| CSP | Allows Firebase Auth/Firestore endpoints and auth domain `jntuh-notes-6ef74.firebaseapp.com` |
| Named production branch in `vercel.json` | None |
| Historical production branch | `main` / `origin/main` |
| Canonical site | `https://jntuh-notes.vercel.app` |
| Build command | `npm run build` = `vite build && node scripts/gen-seo.mjs`, unless the dashboard overrides it |
| Vercel CLI | Not installed on this machine |
| Vercel dashboard | Not opened |
| Production environment variables | Not re-verified |
| Exact live deployment SHA | Not confirmed in the Vercel dashboard |

Live production checks from this audit:

| URL | HTTP status | Meaning |
| --- | --- | --- |
| `/` | 200 | Current public site is up |
| `/signin` | 200 | Current sign-in page is live |
| `/account` | 200 | Current account page is live |
| `/admin/dashboard` | 200 | Current admin route document is live |
| `/dashboard` | 404 | Student Experience dashboard is not a current production route document |
| `/notes` | 404 | Student Experience notes page is not a current production route document |
| `/practice/session/exampleSession01` | 404 | Dynamic practice session path is not a current production route document |
| `/robots.txt` | 200 | Disallows `/admin` only |
| `/sitemap.xml` | 200 | No student route URLs |

Live CSP still includes `https://apis.google.com` and `https://jntuh-notes-6ef74.firebaseapp.com`. Those headers match the CSP already documented for Google sign-in.

Working-tree `scripts/gen-seo.mjs` will prerender `/dashboard`, `/notes`, `/exams`, and `/practice` after the next approved production build. It still does not prerender `/practice/session/:sessionId`. Current production `404.html` still boots the React app shell, so a later client-side session route may still render after an HTTP 404. That path needs a post-deploy browser check. This audit did not execute that check on a Student Experience production build.

A push to `main` is the historical production trigger. This audit did not push.

---

## 8. Remaining authentication checks

### 8.1 Already recorded local evidence

From `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`, `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`, and `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`:

| Check | Recorded result |
| --- | --- |
| Local `/signin` on port `5175` connects to Auth and Firestore emulators | PASS |
| Student A / Student B / admin email/password emulator sign-in | PASS |
| Protected student routes after Student A sign-in | PASS |
| Student B isolation from Student A private data | PASS |
| Admin denial of Student A private notes/exams | PASS |
| Guest redirects for student routes | PASS |
| Authenticated emulator suite | 31/31 PASS |
| Firestore rules suite | 90/90 PASS |
| Google OAuth through the Auth emulator | Not completed |
| Authenticated QA production verdict | NOT READY |

This audit did not re-run those local tests.

### 8.2 Production authentication checks still required

These checks remain open. None of them were executed in this audit.

1. Confirm Firebase Auth authorized domains still include `jntuh-notes.vercel.app`.
2. Confirm production Vercel `VITE_FIREBASE_*` values still target `jntuh-notes-6ef74`.
3. After the approved frontend deploy, complete production email/password sign-in on `https://jntuh-notes.vercel.app/signin`.
4. Complete production Google OAuth sign-in on the production domain.
5. If a Google account already has a password account, complete the existing link-with-password path.
6. Confirm session persistence across refresh.
7. Confirm sign-out returns the visitor to a guest session.
8. Confirm guest visits to `/dashboard`, `/notes`, `/exams`, `/practice`, and `/practice/session/:sessionId` redirect to `/signin`.
9. Confirm admin login still reaches `/admin/dashboard`.
10. Confirm a signed-in admin still cannot read another student's private notes, exams, bookmarks, or practice sessions.
11. Confirm production password-reset mail still works on the production domain.

Historical Google Auth reports from 2026-12-17 recorded an earlier production Google sign-in deployment. Those reports do not replace a Student Experience 2.0 production retest after this frontend is deployed.

### 8.3 Google OAuth blockers

- The Auth emulator cannot complete Google sign-in. Local QA used email/password only.
- Production Google OAuth completion was not executed in this audit.
- Production Student Experience routes depend on a successful signed-in session. Google sign-in therefore remains a production release check.

---

## 9. Production data migration or compatibility risks

### 9.1 Data model

Student records live under `users/{uid}/...`. Client helpers resolve the signed-in uid themselves. No migration script is required to move existing documents.

| Data | Compatibility |
| --- | --- |
| Existing `users/{uid}` profile documents | Remain owner-readable and admin-writable |
| New student subcollections | Start empty. No backfill is required. |
| Analytics, channels, settings | Rules unchanged |
| Existing public catalog, preview, and download gates | Frontend adds bookmark/activity controls. Public browsing should continue. |
| Indexes | None required by current client-side sorting |

Publishing the working-tree rules first is backward compatible with the current production frontend, because that frontend does not read or write the new student subcollections.

Deploying the Student Experience frontend before publishing the rules would leave signed-in students on permission-denied reads and writes.

### 9.2 Can production signed-in journeys be tested safely?

**Current answer: no, not as a release proof.**

Reasons:

1. The live production frontend does not contain Student Experience pages.
2. Working-tree student rules are unpublished. Student writes against current production rules would fail closed.
3. Dedicated production test accounts were not confirmed in this audit.
4. Default local Vite on `5173` / `5174` uses production Firebase.
5. Signing in as a real student and creating, editing, or deleting study records would expose or overwrite that student's private data.
6. Emulator accounts and emulator seed scripts must stay off production. `scripts/seed-student-emulator.mjs` and `scripts/verify-student-emulator-qa.mjs` are hard-coded to `demo-jntuh-notes` and refuse the production project.

Safe production testing becomes possible only after all of the following are true:

1. Dedicated Student A, Student B, and admin test accounts exist, and testers use only those accounts.
2. Approved working-tree rules are published to `jntuh-notes-6ef74`.
3. The scoped frontend is live on `https://jntuh-notes.vercel.app`.
4. Testers create, edit, and delete records only under the dedicated test uids.
5. Testers do not open, export, or screenshot another real student's private records.
6. Testers do not run emulator seed or rules scripts against production.

Until those conditions exist, production signed-in Student Experience journeys should remain unexecuted.

### 9.3 Other compatibility risks

| Risk | Severity | Notes |
| --- | --- | --- |
| Frontend deployed before rules | High | New pages load, then Firestore denies student reads and writes |
| Rules deployed from staging config | High | `firebase.staging.json` must stay off the student app |
| `deploy:rules` has no `--project` flag | Medium | Confirm the active CLI project first |
| Default local Vite points at production | High | Do not use ports `5173` / `5174` for student write QA |
| Practice start race | Medium | `startPracticeSession` lists then writes without a transaction |
| Practice session deep link | Medium | `/practice/session/:sessionId` is not prerendered. Production currently returns HTTP 404 for that path while still serving the SPA shell. Recheck after deploy. |
| Residual practice create-rule gaps | Low | Not owner-isolation failures |
| Live ruleset unread | High | Console rules could differ from committed HEAD rules |
| Vercel env / production branch unread | High | Dashboard settings were not opened |

---

## 10. Recommended deployment sequence

Keep the tree read-only until a release owner approves the next step. When approval exists, use this order.

1. Reconfirm `origin/main` is still `862adf8962c5451c1c42ecedbeab54da1efda75c`, or record the new SHA.
2. Re-run `npm run build`, `git diff --check`, the Firestore emulator rules suite, and the authenticated emulator suite on the release candidate.
3. Confirm the production bundle contains `jntuh-notes-6ef74` and does not contain `demo-jntuh-notes` or `127.0.0.1:9099`.
4. Confirm the Firebase CLI is targeting `jntuh-notes-6ef74`.
5. Read the live published ruleset in the Firebase console and compare it with committed HEAD rules before any publish.
6. Confirm Vercel production branch, build command, and `VITE_FIREBASE_*` values in the dashboard.
7. Provision dedicated Student A, Student B, and admin production test accounts. Use only those credentials.
8. Prepare a scoped commit from the include list in section 3. Leave every exclude-list path untracked. Do not use `git add -A`.
9. Publish working-tree `firestore.rules` to `jntuh-notes-6ef74` only after explicit approval.
10. Recheck the current production frontend after the rules publish. Public browsing, sign-in, and admin should continue to work, because the new rules are additive.
11. Push the scoped commit to `main` only after approval. Confirm the Vercel production deploy for that commit on `https://jntuh-notes.vercel.app`.
12. Confirm production `/dashboard`, `/notes`, `/exams`, and `/practice` return the SPA documents, remain `noindex`, and are robots-disallowed.
13. Run the production authentication checks in section 8 with the dedicated test accounts, including Google OAuth.
14. Run signed-in Student A journeys, Student A vs Student B isolation, admin denial of private student records, and guest redirects.
15. Refresh `/practice/session/:sessionId` on production and confirm the session workspace still loads for the owner.
16. Confirm production `/robots.txt` disallows the student routes and that the sitemap still omits them.

Do not publish rules or push from an unscoped dirty tree.

---

## 11. Rollback strategy

Record these rollback points before any approved release action:

| Item | Rollback target |
| --- | --- |
| Git / Vercel frontend | Current production commit. Local and remote `main` are `862adf8`. Confirm the live Vercel deployment SHA in the dashboard before release. |
| Firestore rules | Committed HEAD `firestore.rules`, with parent `users/{uid}` owner read and admin write, and no student subcollections |
| Firebase project | `jntuh-notes-6ef74` only |

Rollback order:

1. Restore the previous Vercel production deployment first. That removes the Student Experience UI from the live site.
2. If student writes must be closed again, republish the previous production ruleset to `jntuh-notes-6ef74`.
3. Leave any already-written student subcollection documents in place. After the old rules are restored, unmatched student subcollections fall through to default deny. Do not mass-delete student data during rollback unless a separate approval exists.
4. Recheck public browsing, `/signin`, `/account`, admin login, and guest access.
5. Keep the previous rules file and previous Vercel deployment SHA in the release notes.

Frontend rollback alone is enough to hide the new UI. Rules rollback is the step that closes the new student write paths. The additive rules can remain published if the old frontend is restored, because the old frontend does not use the new subcollections.

---

## 12. Evidence used and evidence not collected

### Collected in this audit

- Git branch, HEAD, local tracking, remote `origin/main` SHA, modified files, untracked files
- Working-tree vs committed `firestore.rules`
- `.firebaserc`, `firebase.json`, active `firebase use`, live Firestore indexes
- `vercel.json`, live production headers, live `robots.txt`, live route status codes
- Live production JS scan for project id, emulator host, and Student Experience UI strings
- Local auth, security, emulator, and authenticated QA reports
- Read-only production page checks that did not sign in and did not write data

### Not collected

- Live published Firestore ruleset text
- Vercel dashboard production branch and environment variables
- Exact live Vercel deployment SHA
- Firebase Auth authorized-domain list
- Production email/password sign-in
- Production Google OAuth completion
- Production signed-in Student Experience journeys
- Dedicated production test-account confirmation
- A new `npm run build` or emulator re-run in this audit

Prior local PASS results remain local emulator evidence. They are not production evidence.

---

## 13. Final release verdict

### **NOT READY**

Student Experience 2.0 is locally implemented and locally tested with limitations. It is not ready for production release.

Release remains blocked by:

1. Dirty mixed working tree that is not yet scoped for commit.
2. Student Experience Firestore rules still local and undeployed.
3. Live published ruleset not re-read.
4. Vercel dashboard production branch and environment variables not re-verified.
5. Production signed-in journeys not executed.
6. Production Google OAuth not verified for this release.
7. Dedicated production test accounts not confirmed.
8. Production signed-in student-data testing currently unsafe against real student accounts.
9. Frontend-before-rules deploy hazard still open.

Local authenticated QA remains **PASS WITH LIMITATIONS**. That local result does not make the production release ready.

No application source, Firestore rules, Firebase settings, Vercel settings, git history, or production data were changed while preparing this audit.
