# Student Experience 2.0 — Git Release Scope Report

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only scoping audit. No source file, Firestore rule, git index, commit, remote, or deployment was changed.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**`origin/main`:** `862adf8962c5451c1c42ecedbeab54da1efda75c`

This report classifies the current dirty working tree for a later Student Experience 2.0 release. Nothing was staged. `git add -A` was not used.

---

## 1. Executive summary

The working tree is dirty and mixed. Every currently modified tracked file belongs to Student Experience 2.0 or to the local emulator bootstrap that Student Experience now depends on. Unrelated work is present only as untracked reports and screenshots.

Recommended release scope:

- Stage the Student Experience implementation files.
- Stage `firestore.rules`.
- Stage the Student Experience local QA and rules-test files.
- Stage Student Experience QA documentation that does not embed the emulator password.
- Leave unrelated reports and screenshots untracked.
- Leave `.env.local`, `.env.e2e.local`, `dist/`, and other generated or local files uncommitted.

Two Student Experience reports contain the local emulator password and are marked **REVIEW**. They should stay unstaged until a release owner decides whether that local credential may enter git history.

This audit did not stage, commit, push, or deploy.

---

## 2. Git inspection results

### 2.1 Commands inspected

| Command | Result |
| --- | --- |
| `git status --short` | 18 modified tracked files, mixed untracked Student Experience and unrelated artifacts, nothing staged |
| `git diff --stat` | 18 files changed, 652 insertions, 17 deletions |
| `git diff --name-only` | The same 18 modified tracked paths |
| `git ls-files --others --exclude-standard` | 146 untracked files at inspection time, including screenshot files |
| `git diff --cached --name-only` | Empty |
| `git diff --diff-filter=D --name-only` | No deleted tracked files |

`git status --short` listed screenshot directories as directory entries. `git ls-files --others --exclude-standard` expanded those directories to individual files. This report classifies the expanded file list.

### 2.2 Working-tree facts

| Item | Value |
| --- | --- |
| Staged files | None |
| Modified tracked files | 18 |
| Untracked files | 146 |
| Deleted tracked files | None |
| Unrelated tracked source modifications | None found |
| `.env.local` | Present, ignored by `*.local` |
| `.env.e2e.local` | Present, ignored by `*.local` |
| `dist/` | Present, ignored |
| `firebase.e2e.json` | Already tracked and unmodified |

After this report was written, the scoping report itself became an additional untracked Student Experience document. It is classified below and was not staged.

---

## 3. Classification key

| Category | Meaning |
| --- | --- |
| **INCLUDE — required Student Experience 2.0 implementation** | Needed for the Student Experience app, routes, UI, data services, or SEO/runtime wiring |
| **INCLUDE — required security rules and tests** | Needed for owner Firestore rules or for reproducing the Student Experience security/QA checks |
| **INCLUDE — relevant QA documentation** | Student Experience reports that belong with the release record |
| **EXCLUDE — unrelated reports or screenshots** | Previous project work outside Student Experience 2.0 |
| **REVIEW — uncertain ownership or dependencies** | Related to Student Experience, but not safe to auto-include without an owner decision |

---

## 4. INCLUDE — required Student Experience 2.0 implementation

### 4.1 Modified tracked implementation files

| File | Why it is necessary |
| --- | --- |
| `src/App.jsx` | Registers the protected `/dashboard`, `/notes`, `/exams`, `/practice`, and `/practice/session/:sessionId` routes. It also mounts `BookmarksProvider` and `StudentActivityTracker`. Without this file, the new pages are unreachable. |
| `src/main.jsx` | Imports `src/styles/student.css`. Without this import, Student Experience pages render without their stylesheet. |
| `src/lib/firebase.js` | Student data access uses `loadAuth()` and `loadFirestore()`. The working-tree versions are async and attach the local emulators only in Vite `e2e` mode. The admin harness and student QA entry now import `shouldUseLocalFirebaseEmulators()` from this file. Shipping the new student modules without this bootstrap leaves local QA broken and leaves the production emulator-isolation gate incomplete. |
| `src/components/AuthNav.jsx` | Adds signed-in navigation to the Student Experience pages. |
| `src/components/Sidebar.jsx` | Adds signed-in sidebar links to dashboard, notes, exams, and practice. |
| `src/pages/Account.jsx` | Adds signed-in account-page links into the Student Experience pages. |
| `src/components/DocumentCard.jsx` | Adds the save-PDF control and accepts catalog `groupId` / `folderId` for bookmark records. |
| `src/components/FileTree.jsx` | Passes `groupId` / `folderId` into `DocumentCard`, which bookmark saves need for catalog context. |
| `src/components/PdfViewer.jsx` | Adds the save-PDF control in document preview. |
| `src/pages/SubjectPage.jsx` | Passes subject/year/group/folder context into the file tree and preview so saved PDFs keep catalog identity. |
| `src/pages/QuestionsPage.jsx` | Adds the save-PDF control on question-set rows. |
| `src/pages/SearchPage.jsx` | Adds the save-PDF control and the `data-doc-action="open"` marker used by activity tracking. |
| `src/lib/meta.js` | Maps student paths to route kinds used by titles, breadcrumbs, and robots tags. |
| `src/lib/seo.js` | Supplies student page titles, descriptions, breadcrumbs, and `noindex`. |
| `public/robots.txt` | Disallows `/dashboard`, `/notes`, `/exams`, and `/practice` so signed-in student pages stay out of crawlers. |
| `scripts/gen-seo.mjs` | Writes production HTML documents for the student routes and keeps those routes out of the sitemap. Current production returns HTTP 404 for `/dashboard` and `/notes` because those route documents are absent. |

### 4.2 Untracked implementation files

| File | Why it is necessary |
| --- | --- |
| `src/pages/Dashboard.jsx` | Student learning dashboard page. `App.jsx` imports it. |
| `src/pages/Notes.jsx` | Personal notes page. `App.jsx` imports it. |
| `src/pages/Exams.jsx` | Exam timetable and countdown page. `App.jsx` imports it. |
| `src/pages/Practice.jsx` | PYQ Practice Arena listing page. `App.jsx` imports it. |
| `src/pages/PracticeSession.jsx` | Practice session workspace. `App.jsx` imports it. |
| `src/components/BookmarkButton.jsx` | Save/unsave control used by document cards, preview, search, and questions. |
| `src/components/StudentActivityTracker.jsx` | Records signed-in view/open/download activity for the dashboard. `App.jsx` mounts it. |
| `src/context/BookmarksContext.jsx` | Shared bookmark state for the save control and dashboard. `App.jsx` mounts the provider. |
| `src/styles/student.css` | Student Experience stylesheet imported by `main.jsx` and the local student QA entry. |
| `src/lib/studentDb.js` | Shared owner Firestore access. Every student collection helper depends on it. It also exports `isResourceId`, which `BookmarkButton` uses. |
| `src/lib/studentData.js` | Barrel used by dashboard, notes, exams, practice, bookmarks context, and activity tracking. Omitting it breaks the student pages. |
| `src/lib/studentBookmarks.js` | Bookmark reads and writes under `users/{uid}/bookmarks`. Re-exported by `studentData.js`. |
| `src/lib/studentNotes.js` | Notes CRUD under `users/{uid}/notes`. Re-exported by `studentData.js`. |
| `src/lib/studentExams.js` | Exam CRUD under `users/{uid}/exams`. Re-exported by `studentData.js`. Depends on `studentTime.js`. |
| `src/lib/studentProgress.js` | Study-progress records under `users/{uid}/progress`. Re-exported by `studentData.js`. |
| `src/lib/studentPractice.js` | Practice-session reads and writes under `users/{uid}/practiceSessions`. Re-exported by `studentData.js`. Depends on `practiceTimer.js`. |
| `src/lib/studentActivity.js` | Recent-activity records under `users/{uid}/activity`. Re-exported by `studentData.js`. |
| `src/lib/studentPreferences.js` | Academic year/semester document `users/{uid}/preferences/academic`. Re-exported by `studentData.js`. |
| `src/lib/studentCatalog.js` | Resolves saved file ids against the existing catalog. Used by bookmarks and activity snapshots. Depends on already-tracked `src/lib/search.js` and `src/data/site.js`. |
| `src/lib/studentTime.js` | Asia/Kolkata exam date helpers. Used by exams and re-exported by `studentData.js`. |
| `src/lib/practiceTimer.js` | Practice duration, remaining time, and session summary helpers. Used by practice sessions and re-exported by `studentData.js`. |
| `src/lib/pyqCatalog.js` | Derives previous-year papers from the existing catalog. Re-exported by `studentData.js` for Practice Arena. |
| `src/lib/useStudentDashboard.js` | Dashboard data hook used by `Dashboard.jsx`. |

These untracked source files are required together. Staging only the page files would leave the production build unable to resolve imports.

---

## 5. INCLUDE — required security rules and tests

| File | Status | Why it is necessary |
| --- | --- | --- |
| `firestore.rules` | Modified tracked | Working-tree rules add owner student subcollections and field validation. Current production/HEAD rules do not allow those student paths. The frontend release is incomplete without this file. |
| `scripts/test-student-data-rules.mjs` | Untracked | Emulator rules suite for owner isolation and field validation. It refuses non-`demo-` project ids and depends on `firestore.rules` plus already-tracked `firebase.e2e.json`. |
| `scripts/seed-student-emulator.mjs` | Untracked | Creates the local Student A, Student B, and admin emulator identities used by authenticated QA. It is hard-coded to `demo-jntuh-notes` and refuses production project `jntuh-notes-6ef74`. |
| `scripts/verify-student-emulator-qa.mjs` | Untracked | Authenticated emulator isolation suite. Create and update are asserted separately against the working-tree rules. |
| `e2e/student-qa.html` | Untracked | Local student QA HTML entry. Production `vite build` does not use this file as the app entry. |
| `e2e/student-qa-main.jsx` | Untracked | Local student QA bootstrap. It imports `shouldUseLocalFirebaseEmulators()` from `src/lib/firebase.js` and `src/styles/student.css`. |
| `e2e/harness-main.jsx` | Modified tracked | Existing admin e2e harness now requires the shared emulator gate in `src/lib/firebase.js`. If `firebase.js` is released without this harness change, the existing local admin harness fails its new gate check. |

### 5.1 `firestore.rules` confirmation

`firestore.rules` **is included** in the intended release.

- It is currently modified and unstaged.
- `firebase.json` already deploys this file.
- `firebase.e2e.json` already points the emulator at this file.
- The intended staging list contains the explicit path `firestore.rules`.

### 5.2 Local credential note for included test scripts

`scripts/seed-student-emulator.mjs` and `scripts/verify-student-emulator-qa.mjs` contain the emulator-only password `EmulatorQa-Only-2026`. That value is a local demo credential, not a production secret. The scripts remain **INCLUDE** because the authenticated QA workflow cannot be reproduced without them. They must never be pointed at production.

---

## 6. INCLUDE — relevant QA documentation

These Student Experience documents do not embed the emulator password. They are relevant QA documentation.

| File | Role |
| --- | --- |
| `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md` | Phase 1 audit |
| `STUDENT_EXPERIENCE_PHASE_2_REPORT.md` | Phase 2 rules/architecture report |
| `STUDENT_EXPERIENCE_PHASE_3_REPORT.md` | Phase 3 report |
| `STUDENT_EXPERIENCE_PHASE_4_REPORT.md` | Phase 4 report |
| `STUDENT_EXPERIENCE_PHASE_5_REPORT.md` | Phase 5 report |
| `STUDENT_EXPERIENCE_PHASE_6_REPORT.md` | Phase 6 report |
| `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md` | Phase 7 final QA report |
| `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md` | Earlier release-readiness audit |
| `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md` | Emulator security retest |
| `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md` | Final authenticated QA report |
| `STUDENT_EXPERIENCE_2_FINAL_PRODUCTION_READINESS_AUDIT.md` | Production readiness audit |
| `STUDENT_EXPERIENCE_2_GIT_RELEASE_SCOPE_REPORT.md` | This scoping report |

These documents are not required for the Vercel runtime build. They are included here because the requested categories treat relevant Student Experience QA documentation as release documentation. A release owner may still choose a source-only commit and leave all markdown untracked. That choice is an owner decision, not a source-dependency requirement.

---

## 7. REVIEW — uncertain ownership or dependencies

| File | Why it is REVIEW |
| --- | --- |
| `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md` | Student Experience documentation, but it records the emulator password `EmulatorQa-Only-2026` in plain text. |
| `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md` | Student Experience documentation, but it records the same emulator password in plain text. |

These two files are related to Student Experience 2.0. They are not unrelated previous-project work. They are also not safe to auto-stage, because committing them would put the local emulator password into git history.

Leave both files untracked until a release owner decides one of the following:

1. Keep them untracked.
2. Redact the password, then include the redacted reports.
3. Accept the emulator-only password in repository history.

This audit does not guess that decision.

No other file had uncertain ownership. The modified tracked set contains no unrelated source change. The unrelated untracked set is previous theme, Google Auth, mobile, PDF, and responsive work.

---

## 8. EXCLUDE — unrelated reports or screenshots

Leave every path below untracked. None of these files is required to build or run Student Experience 2.0.

### 8.1 Unrelated reports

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

### 8.2 Unrelated screenshots

`DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/`

- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/01-home-desktop-light.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/02-home-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/03-signin-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/04-signup-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/05-years-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/06-search-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/07-subjects-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/08-admin-login-desktop-dark.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/09-admin-login-desktop-light.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/10-signin-desktop-light.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/11-home-mobile-light.png`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/12-home-mobile-dark.png`

`PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/`

- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/01-guest-documentcard-gated.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/02-guest-documentcard-signin-next.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/03-guest-search-gated.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/04-guest-search-signin-next.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/05-guest-questions-gated.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/06-guest-preview-modal.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/07-guest-modal-download-signin.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/08-guest-documentcard-preview-open.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/09-regression-year-subjects.png`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/10-edge-unsafe-next-rejected.png`

`PDF_PREVIEW_PHASE_2_SCREENSHOTS/`

- `PDF_PREVIEW_PHASE_2_SCREENSHOTS/01-modal-desktop-dbms.png`
- `PDF_PREVIEW_PHASE_2_SCREENSHOTS/02-modal-mobile-dbms.png`

`PDF_PREVIEW_PHASE_3_SCREENSHOTS/`

- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/01-modal-desktop-dbms.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/01-y1-m1-math-unit1-1920.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/01b-y1-m1-cdp-1920.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/02-modal-mobile-dbms.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/02-y2-dbms-unit1-1366-cdp.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/02-y2-dbms-unit1-1366.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/03-y4-cc-mobile-390-cdp.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/04-search-dbms-unit1.png`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/05-questions-java-imp.png`

`PDF_PREVIEW_PHASE_8_SCREENSHOTS/`

- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/01-prod-y1-m1-desktop.png`
- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/02-prod-y2-dbms-desktop.png`
- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/03-prod-y4-cc-mobile-390.png`
- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/04-prod-search-dbms.png`
- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/05-prod-questions-java.png`

`theme-test-screenshots/`

- `theme-test-screenshots/01-home-light.png`
- `theme-test-screenshots/02-home-dark.png`
- `theme-test-screenshots/admin-dark.png`
- `theme-test-screenshots/legal-dark.png`
- `theme-test-screenshots/missing-dark.png`
- `theme-test-screenshots/mobile-home-dark.png`
- `theme-test-screenshots/mobile-home-light.png`
- `theme-test-screenshots/phase5/01-home-desktop-light.png`
- `theme-test-screenshots/phase5/02-home-desktop-dark.png`
- `theme-test-screenshots/phase5/03-signin-dark-auth-card.png`
- `theme-test-screenshots/phase5/04-admin-login-dark.png`
- `theme-test-screenshots/phase5/05-admin-login-light.png`
- `theme-test-screenshots/phase5/06-mobile-home-light.png`
- `theme-test-screenshots/phase5/07-mobile-home-dark.png`
- `theme-test-screenshots/phase5/vqa-h1-chips-dark.png`
- `theme-test-screenshots/phase5/vqa-h1-chips-light.png`
- `theme-test-screenshots/phase5/vqa-h1-r52-desktop-dark-hover.png`
- `theme-test-screenshots/phase5/vqa-h1-r52-desktop-dark.png`
- `theme-test-screenshots/phase5/vqa-h1-r52-desktop-light.png`
- `theme-test-screenshots/phase5/vqa-h1-r52-mobile-dark.png`
- `theme-test-screenshots/phase5/vqa-h1-r52-mobile-light.png`
- `theme-test-screenshots/questions-dark.png`
- `theme-test-screenshots/search-dark.png`
- `theme-test-screenshots/signin-dark.png`
- `theme-test-screenshots/sitemaps-dark.png`
- `theme-test-screenshots/year1-dark.png`
- `theme-test-screenshots/years-dark.png`

---

## 9. Dependencies between files

### 9.1 Runtime import chain

```
src/main.jsx
  -> src/styles/student.css
  -> src/App.jsx
       -> src/pages/Dashboard.jsx
       -> src/pages/Notes.jsx
       -> src/pages/Exams.jsx
       -> src/pages/Practice.jsx
       -> src/pages/PracticeSession.jsx
       -> src/components/StudentActivityTracker.jsx
       -> src/context/BookmarksContext.jsx

Student pages / bookmarks / activity
  -> src/lib/studentData.js
       -> src/lib/studentDb.js -> src/lib/firebase.js
       -> src/lib/studentBookmarks.js
       -> src/lib/studentNotes.js
       -> src/lib/studentExams.js -> src/lib/studentTime.js
       -> src/lib/studentProgress.js
       -> src/lib/studentPractice.js -> src/lib/practiceTimer.js
       -> src/lib/studentActivity.js
       -> src/lib/studentPreferences.js
       -> src/lib/studentCatalog.js -> already-tracked src/lib/search.js and src/data/site.js
       -> src/lib/pyqCatalog.js -> already-tracked src/lib/search.js
       -> src/lib/studentTime.js
       -> src/lib/practiceTimer.js

src/pages/Dashboard.jsx
  -> src/lib/useStudentDashboard.js -> src/lib/studentData.js

Bookmark UI
  -> src/components/BookmarkButton.jsx
       -> src/context/BookmarksContext.jsx
       -> src/lib/studentDb.js
  -> used by DocumentCard, PdfViewer, QuestionsPage, SearchPage
```

### 9.2 Existing pages that must ship with the new modules

These already-tracked files import new Student Experience modules. They cannot be committed alone without the untracked files they import:

- `src/App.jsx`
- `src/main.jsx`
- `src/components/DocumentCard.jsx`
- `src/components/PdfViewer.jsx`
- `src/pages/QuestionsPage.jsx`
- `src/pages/SearchPage.jsx`

### 9.3 SEO and production routing

- `src/lib/meta.js`, `src/lib/seo.js`, `scripts/gen-seo.mjs`, and `public/robots.txt` must ship together.
- `scripts/gen-seo.mjs` creates the production HTML documents for `/dashboard`, `/notes`, `/exams`, and `/practice`.
- Current live production returns HTTP 404 for those paths because the committed generator does not emit those documents.

### 9.4 Rules and data services

- Student writes target `users/{uid}/preferences/academic`, `bookmarks`, `notes`, `exams`, `progress`, `practiceSessions`, and `activity`.
- Those paths exist only in working-tree `firestore.rules`.
- A frontend-only commit would leave signed-in student reads and writes denied on production until the rules are published.

### 9.5 Local QA coupling

- `e2e/harness-main.jsx` and `e2e/student-qa-main.jsx` both import `shouldUseLocalFirebaseEmulators()` from `src/lib/firebase.js`.
- `scripts/test-student-data-rules.mjs` depends on working-tree `firestore.rules` and already-tracked `firebase.e2e.json`.
- Local emulator QA also depends on git-ignored `.env.e2e.local`. That env file must remain local.

### 9.6 Already-tracked dependencies that do not need staging

These files are required at runtime or for local QA, and they are already in git. They are unmodified, so they are not part of the staging list:

- `firebase.json`
- `firebase.e2e.json`
- `.firebaserc`
- `firestore.indexes.json`
- `.env.example`
- `e2e/README.md`
- `e2e/harness.html`
- `e2e/seed.mjs`
- `src/context/AuthContext.jsx`
- `src/components/ProtectedRoute.jsx`
- `src/lib/search.js`
- `src/data/site.js`
- `vercel.json`
- `package.json`

---

## 10. Unrelated work will not be overwritten

Confirmed:

- No unrelated tracked source file is modified.
- No tracked file is deleted.
- Unrelated reports and screenshots are untracked. A scoped `git add -- <explicit paths>` does not stage them and does not change their contents.
- Existing committed Google Auth, PDF, theme, and routing work remains on `main` at `862adf8`.
- Student Experience changes to shared UI files are additive: bookmark controls, student navigation, catalog context, and SEO for the new routes.

A later `git add -A` or `git add .` would stage the unrelated untracked reports and screenshots. That is why the staging command must use explicit file paths.

This audit did not delete, move, or rewrite any unrelated file.

---

## 11. Generated or sensitive files that must not be committed

| Path | Reason |
| --- | --- |
| `.env.local` | Local production Firebase web config. Ignored by `*.local`. Preserve it on disk. Do not commit it. |
| `.env.e2e.local` | Local emulator demo config. Ignored by `*.local`. Preserve it on disk. Do not commit it. |
| `dist/` | Generated production build output. Ignored. |
| `node_modules/` | Installed dependencies. Ignored. |
| `.firebase/` | Local Firebase cache. Ignored. |
| `serviceAccount*.json` | Admin SDK keys. Ignored and must never be committed. |
| `*firebase-adminsdk*.json` | Admin SDK keys. Ignored and must never be committed. |

Preserve `.env.local` and `.env.e2e.local` exactly as local files. Student Experience release scoping does not require editing, replacing, or staging either file.

No service-account JSON, `.pem`, or Firebase debug log was found in the untracked file list.

---

## 12. Exact intended Git staging list

The intended staging list is the INCLUDE set only. REVIEW files and EXCLUDE files stay unstaged.

### 12.1 Implementation

1. `firestore.rules` is listed with the security files below. The implementation files are:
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

### 12.2 Security rules and tests

41. `firestore.rules`
42. `e2e/harness-main.jsx`
43. `e2e/student-qa.html`
44. `e2e/student-qa-main.jsx`
45. `scripts/seed-student-emulator.mjs`
46. `scripts/test-student-data-rules.mjs`
47. `scripts/verify-student-emulator-qa.mjs`

### 12.3 Relevant QA documentation

48. `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`
49. `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`
50. `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`
51. `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`
52. `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`
53. `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`
54. `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`
55. `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`
56. `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`
57. `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`
58. `STUDENT_EXPERIENCE_2_FINAL_PRODUCTION_READINESS_AUDIT.md`
59. `STUDENT_EXPERIENCE_2_GIT_RELEASE_SCOPE_REPORT.md`

### 12.4 Left unstaged on purpose

- `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md` — REVIEW
- `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md` — REVIEW
- Every EXCLUDE report and screenshot in section 8
- `.env.local`
- `.env.e2e.local`
- `dist/`

If the release owner wants a source-only commit, stage sections 12.1 and 12.2 only, and leave all markdown untracked.

---

## 13. Proposed exact-file Git staging command

This command is a proposal only. This audit did **not** run it.

```powershell
git add -- `
  firestore.rules `
  public/robots.txt `
  scripts/gen-seo.mjs `
  src/App.jsx `
  src/components/AuthNav.jsx `
  src/components/DocumentCard.jsx `
  src/components/FileTree.jsx `
  src/components/PdfViewer.jsx `
  src/components/Sidebar.jsx `
  src/lib/firebase.js `
  src/lib/meta.js `
  src/lib/seo.js `
  src/main.jsx `
  src/pages/Account.jsx `
  src/pages/QuestionsPage.jsx `
  src/pages/SearchPage.jsx `
  src/pages/SubjectPage.jsx `
  src/components/BookmarkButton.jsx `
  src/components/StudentActivityTracker.jsx `
  src/context/BookmarksContext.jsx `
  src/lib/practiceTimer.js `
  src/lib/pyqCatalog.js `
  src/lib/studentActivity.js `
  src/lib/studentBookmarks.js `
  src/lib/studentCatalog.js `
  src/lib/studentData.js `
  src/lib/studentDb.js `
  src/lib/studentExams.js `
  src/lib/studentNotes.js `
  src/lib/studentPractice.js `
  src/lib/studentPreferences.js `
  src/lib/studentProgress.js `
  src/lib/studentTime.js `
  src/lib/useStudentDashboard.js `
  src/pages/Dashboard.jsx `
  src/pages/Exams.jsx `
  src/pages/Notes.jsx `
  src/pages/Practice.jsx `
  src/pages/PracticeSession.jsx `
  src/styles/student.css `
  e2e/harness-main.jsx `
  e2e/student-qa.html `
  e2e/student-qa-main.jsx `
  scripts/seed-student-emulator.mjs `
  scripts/test-student-data-rules.mjs `
  scripts/verify-student-emulator-qa.mjs `
  STUDENT_EXPERIENCE_PHASE_1_AUDIT.md `
  STUDENT_EXPERIENCE_PHASE_2_REPORT.md `
  STUDENT_EXPERIENCE_PHASE_3_REPORT.md `
  STUDENT_EXPERIENCE_PHASE_4_REPORT.md `
  STUDENT_EXPERIENCE_PHASE_5_REPORT.md `
  STUDENT_EXPERIENCE_PHASE_6_REPORT.md `
  STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md `
  STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md `
  STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md `
  STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md `
  STUDENT_EXPERIENCE_2_FINAL_PRODUCTION_READINESS_AUDIT.md `
  STUDENT_EXPERIENCE_2_GIT_RELEASE_SCOPE_REPORT.md
```

Do not replace this command with `git add -A`, `git add .`, or `git add --all`.

After any later approved staging, verify with:

```powershell
git diff --cached --name-only
git status --short
```

The cached name list should match section 12 exactly. Unrelated reports and screenshots should remain untracked.

---

## 14. Uncertainties

1. Whether Student Experience markdown belongs in the same commit as the application source. The runtime build does not need those documents. This report includes them as relevant QA documentation and also records the source-only alternative.
2. Whether `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md` and `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md` may enter git history while they still contain the emulator password. Those two files stay REVIEW.
3. Whether the already-tracked admin harness change in `e2e/harness-main.jsx` must ship in the production commit. It must ship with `src/lib/firebase.js` if local admin e2e is to keep working. It is not required for the Vercel production bundle.
4. This scoping pass did not re-read live production Firestore rules, Vercel dashboard settings, or production signed-in journeys. Those items remain outside git scoping.

---

## 15. Confirmation

- Read-only audit.
- No source file was modified, except for creating this report.
- `firestore.rules` was not modified.
- Nothing was staged.
- Nothing was committed.
- Nothing was pushed.
- Nothing was deployed.
- No unrelated file was deleted or moved.
- `.env.local` and `.env.e2e.local` were left in place and unstaged.
- `firestore.rules` is in the intended staging list.
