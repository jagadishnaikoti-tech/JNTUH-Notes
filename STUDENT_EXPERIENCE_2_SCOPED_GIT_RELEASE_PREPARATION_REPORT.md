# Student Experience 2.0 — Scoped Git Release Preparation

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Preparation only. No file was staged, committed, pushed, or deployed. `git add -A` was not used. Application source, Firestore rules, env files, and unrelated working-tree files were not modified.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**`origin/main`:** `862adf8962c5451c1c42ecedbeab54da1efda75c`

This report identifies the exact files required to release Student Experience 2.0. It does not stage them.

---

## 1. Executive summary

The working tree is dirty and mixed. Student Experience 2.0 runtime files, the already deployed `firestore.rules`, and the Firebase E2E emulator bootstrap can be separated from unrelated reports, screenshots, collector-test edits, env files, `dist/`, and rules backups.

`firestore.rules` SHA-256 is still:

`6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`

That hash matches `firestore.rules.candidate` and the previously published production ruleset. Nothing is currently staged.

The proposed staging set is the 41 files in section 4. Reports, screenshots, local QA scripts, collector tests, backups, env files, and build output stay out of the release commit.

### Final verdict: **READY FOR SCOPED STAGING**

The required release files are identified, their imports resolve against that set plus already-tracked dependencies, and the rules hash matches. Staging itself still requires a later explicit instruction. This report does not stage, commit, push, or deploy.

---

## 2. Current git status

| Item | Value |
| --- | --- |
| Branch | `main`, tracking `origin/main` |
| HEAD | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| Latest commit | `Update brand and branch labels to include AIDS` |
| Staged files | None |
| Modified tracked files | 25 |
| Untracked files | 157 |
| Deleted tracked files | None |
| `.env.local` | Present, ignored by `*.local` |
| `.env.e2e.local` | Present, ignored by `*.local` |
| `dist/` | Present, ignored |

`git diff --stat` at inspection time: 25 files changed, 892 insertions, 140 deletions.

Modified tracked files:

```
collector/tests/rules/collector.staging.rules.test.mjs
collector/tests/rules/firestore.rules.test.mjs
collector/tests/rules/ingest.e2e.rules.test.mjs
collector/tests/rules/ingest.promotion.rules.test.mjs
collector/tests/rules/staging.rules.test.mjs
collector/tests/safety.test.mjs
collector/tests/stagingDatabase.test.mjs
e2e/harness-main.jsx
firestore.rules
public/robots.txt
scripts/gen-seo.mjs
src/App.jsx
src/components/AuthNav.jsx
src/components/DocumentCard.jsx
src/components/FileTree.jsx
src/components/PdfViewer.jsx
src/components/Sidebar.jsx
src/lib/firebase.js
src/lib/meta.js
src/lib/seo.js
src/main.jsx
src/pages/Account.jsx
src/pages/QuestionsPage.jsx
src/pages/SearchPage.jsx
src/pages/SubjectPage.jsx
```

Every modified tracked file was inspected. The seven `collector/tests/**` files are collector-test updates. The other 18 modified tracked files are Student Experience 2.0, SEO, bookmark, navigation, or E2E bootstrap changes.

---

## 3. Rules hash verification

| File | SHA-256 | Required? |
| --- | --- | --- |
| Working-tree `firestore.rules` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | Yes. Matches the required hash |
| `firestore.rules.candidate` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | Same content; backup/candidate file stays untracked |
| HEAD `firestore.rules` | `73C2F745F73B64D40C226FDB1550932BA2F3ACDCC0CB4BC6A91B6CDF987661C6` | Different from the deployed rules |
| `firestore.rules.working-tree.bak` | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` | Local backup; exclude |
| `firestore.rules.production-live-backup` | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` | Pre-deploy live backup; exclude |

Working-tree `firestore.rules` contains the seven owner student subcollections: `preferences`, `bookmarks`, `notes`, `exams`, `progress`, `practiceSessions`, and `activity`. It also preserves the live ingest matches for `ingestItems`, `ingestRuns`, and `ingestSourceHealth`.

HEAD rules do not contain those student subcollections. The frontend release is incomplete without committing the working-tree `firestore.rules`.

---

## 4. Exact files proposed for staging

These 41 files are the proposed later staging set. They are not staged now.

### 4.1 Security rules

1. `firestore.rules`

### 4.2 Routes, app shell, auth, navigation, and bookmarks

2. `src/App.jsx`  
   Adds the five protected student routes, `BookmarksProvider`, and `StudentActivityTracker`.
3. `src/main.jsx`  
   Imports `src/styles/student.css`.
4. `src/components/AuthNav.jsx`  
   Adds signed-in links to dashboard, notes, exams, and practice.
5. `src/components/Sidebar.jsx`  
   Adds signed-in sidebar links. `BookMarked` is already imported.
6. `src/pages/Account.jsx`  
   Adds account-page links into the student routes.
7. `src/components/DocumentCard.jsx`  
   Adds `BookmarkButton` and catalog `groupId` / `folderId`.
8. `src/components/FileTree.jsx`  
   Passes `groupId` / `folderId` into `DocumentCard`.
9. `src/components/PdfViewer.jsx`  
   Adds `BookmarkButton` in document preview.
10. `src/pages/SubjectPage.jsx`  
    Passes subject catalog identity into the file tree and preview.
11. `src/pages/QuestionsPage.jsx`  
    Adds `BookmarkButton` on question-set rows.
12. `src/pages/SearchPage.jsx`  
    Adds `BookmarkButton` and the `data-doc-action="open"` activity marker.
13. `src/components/BookmarkButton.jsx`
14. `src/context/BookmarksContext.jsx`
15. `src/components/StudentActivityTracker.jsx`

`src/components/ProtectedRoute.jsx` is already tracked and unmodified. Student routes reuse it.

### 4.3 Student pages, data services, hooks, and CSS

16. `src/pages/Dashboard.jsx`
17. `src/pages/Notes.jsx`
18. `src/pages/Exams.jsx`
19. `src/pages/Practice.jsx`
20. `src/pages/PracticeSession.jsx`
21. `src/lib/studentData.js`
22. `src/lib/studentDb.js`
23. `src/lib/studentBookmarks.js`
24. `src/lib/studentNotes.js`
25. `src/lib/studentExams.js`
26. `src/lib/studentProgress.js`
27. `src/lib/studentPractice.js`
28. `src/lib/studentActivity.js`
29. `src/lib/studentPreferences.js`
30. `src/lib/studentCatalog.js`
31. `src/lib/studentTime.js`
32. `src/lib/practiceTimer.js`
33. `src/lib/pyqCatalog.js`
34. `src/lib/useStudentDashboard.js`
35. `src/styles/student.css`

### 4.4 Firebase E2E emulator bootstrap

36. `src/lib/firebase.js`  
    Adds the E2E-only emulator gate. `loadAuth()` and `loadFirestore()` become async and connect emulators only when `DEV`, `MODE === "e2e"`, and project `demo-jntuh-notes`.
37. `e2e/harness-main.jsx`  
    Existing admin E2E harness now requires `shouldUseLocalFirebaseEmulators()` and relies on the shared bootstrap instead of connecting emulators itself. Shipping `firebase.js` without this harness change would break the already-tracked local admin harness.

### 4.5 SEO and metadata for student routes

38. `src/lib/meta.js`
39. `src/lib/seo.js`
40. `scripts/gen-seo.mjs`
41. `public/robots.txt`

These files add student titles, breadcrumbs, `noindex`, prerendered HTML for `/dashboard`, `/notes`, `/exams`, and `/practice`, sitemap exclusion, and robots `Disallow` lines.

### 4.6 Proposed later staging command

Do not run this now. When staging is later authorized, add only these explicit paths:

```powershell
git add -- `
  firestore.rules `
  e2e/harness-main.jsx `
  public/robots.txt `
  scripts/gen-seo.mjs `
  src/App.jsx `
  src/main.jsx `
  src/lib/firebase.js `
  src/lib/meta.js `
  src/lib/seo.js `
  src/components/AuthNav.jsx `
  src/components/BookmarkButton.jsx `
  src/components/DocumentCard.jsx `
  src/components/FileTree.jsx `
  src/components/PdfViewer.jsx `
  src/components/Sidebar.jsx `
  src/components/StudentActivityTracker.jsx `
  src/context/BookmarksContext.jsx `
  src/pages/Account.jsx `
  src/pages/Dashboard.jsx `
  src/pages/Exams.jsx `
  src/pages/Notes.jsx `
  src/pages/Practice.jsx `
  src/pages/PracticeSession.jsx `
  src/pages/QuestionsPage.jsx `
  src/pages/SearchPage.jsx `
  src/pages/SubjectPage.jsx `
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
  src/styles/student.css
```

Do not use `git add -A`. Do not add directories wholesale.

---

## 5. Exact files excluded

### 5.1 Explicitly excluded local, generated, and backup files

- `.env.local`
- `.env.e2e.local`
- `dist/`
- `firestore.rules.candidate`
- `firestore.rules.working-tree.bak`
- `firestore.rules.production-live-backup`
- `firestore-debug.log` (0-byte local emulator log present on disk)
- `node_modules/`
- `.firebase/`

### 5.2 Collector work

These modified tracked files are collector-test updates. They are not required for the Student Experience frontend runtime or for the already deployed rules to function:

- `collector/tests/rules/collector.staging.rules.test.mjs`
- `collector/tests/rules/firestore.rules.test.mjs`
- `collector/tests/rules/ingest.e2e.rules.test.mjs`
- `collector/tests/rules/ingest.promotion.rules.test.mjs`
- `collector/tests/rules/staging.rules.test.mjs`
- `collector/tests/safety.test.mjs`
- `collector/tests/stagingDatabase.test.mjs`

Leave them modified and unstaged. Preserve that unrelated working-tree work.

### 5.3 Local Student Experience QA tooling

These files support local emulator QA. Production `vite build` does not use them as the app entry. They are not required to release the Vercel frontend:

- `e2e/student-qa.html`
- `e2e/student-qa-main.jsx`
- `scripts/seed-student-emulator.mjs`
- `scripts/test-student-data-rules.mjs`
- `scripts/verify-student-emulator-qa.mjs`

`scripts/seed-student-emulator.mjs` and `scripts/verify-student-emulator-qa.mjs` contain the local emulator password. Keep them untracked for this release.

### 5.4 Student Experience reports

These documents are related to Student Experience 2.0, but they are not required to build or run the release:

- `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`
- `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`
- `STUDENT_EXPERIENCE_2_CANDIDATE_ADOPTION_AND_VALIDATION_REPORT.md`
- `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`
- `STUDENT_EXPERIENCE_2_FINAL_DEPLOYMENT_PREPARATION_AUDIT.md`
- `STUDENT_EXPERIENCE_2_FINAL_FIRESTORE_RULES_CANDIDATE_REPORT.md`
- `STUDENT_EXPERIENCE_2_FINAL_FRONTEND_DEPLOYMENT_AUDIT.md`
- `STUDENT_EXPERIENCE_2_FINAL_PRODUCTION_READINESS_AUDIT.md`
- `STUDENT_EXPERIENCE_2_FIRESTORE_PRODUCTION_SECURITY_REVIEW.md`
- `STUDENT_EXPERIENCE_2_GIT_RELEASE_SCOPE_REPORT.md`
- `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_PRODUCTION_FIRESTORE_DEPLOYMENT_REPORT.md`
- `STUDENT_EXPERIENCE_2_PRODUCTION_RULES_RECONCILIATION_REPORT.md`
- `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`
- `STUDENT_EXPERIENCE_2_SCOPED_GIT_RELEASE_PREPARATION_REPORT.md`

`STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md` and `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md` also contain the local emulator password. Keep every report untracked for this scoped application release.

### 5.5 Unrelated reports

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

### 5.6 Unrelated screenshots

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

Preserve every excluded file on disk. This preparation does not delete, revert, or rewrite them.

---

## 6. Dependency and import verification

The proposed 41-file set is closed for the production app graph. New student files import either each other or already-tracked modules.

| Consumer | Required imports | In proposed set or already tracked? |
| --- | --- | --- |
| `src/App.jsx` | `Dashboard`, `Notes`, `Exams`, `Practice`, `PracticeSession`, `StudentActivityTracker`, `BookmarksProvider`, existing `ProtectedRoute` | Yes |
| `src/main.jsx` | `src/styles/student.css` | Yes |
| Student pages | `studentData.js`, and Dashboard also `useStudentDashboard.js`, `BookmarksContext`, `PdfViewer` | Yes |
| `src/lib/studentData.js` | All `student*.js` helpers, `practiceTimer.js`, `pyqCatalog.js` | Yes |
| `src/lib/studentDb.js` | `firebase.js` | Yes, modified `firebase.js` is in the set |
| `src/lib/studentExams.js` | `studentDb.js`, `studentTime.js`, `firebase.js` | Yes |
| `src/lib/studentPractice.js` | `studentDb.js`, `practiceTimer.js`, `firebase.js` | Yes |
| `src/lib/studentCatalog.js` | already-tracked `search.js` and `src/data/site.js` | Already tracked |
| `src/lib/pyqCatalog.js` | already-tracked `search.js` | Already tracked |
| `BookmarkButton.jsx` | `BookmarksContext`, `studentDb.js` `isResourceId`, existing auth/toast | Yes |
| `BookmarksContext.jsx` | `studentData.js`, existing `AuthContext` | Yes |
| `StudentActivityTracker.jsx` | `studentData.js`, existing `AuthContext` | Yes |
| `DocumentCard.jsx`, `PdfViewer.jsx`, `QuestionsPage.jsx`, `SearchPage.jsx` | `BookmarkButton.jsx` | Yes |
| `FileTree.jsx` / `SubjectPage.jsx` | catalog ids needed by bookmark saves | Yes, both in the set |
| `e2e/harness-main.jsx` | `shouldUseLocalFirebaseEmulators` from `firebase.js` | Yes |
| `src/lib/seo.js` / `src/lib/meta.js` / `scripts/gen-seo.mjs` | student route kinds used by `src/lib/head.js` | Yes |

Partial staging would break the production build. Examples:

- Staging `src/App.jsx` without the five page files leaves unresolved imports.
- Staging the pages without `studentData.js` and the student helpers leaves unresolved imports.
- Staging `main.jsx` without `student.css` leaves a missing stylesheet import.
- Staging bookmark call sites without `BookmarkButton.jsx` and `BookmarksContext.jsx` leaves unresolved imports.
- Staging `firebase.js` without `e2e/harness-main.jsx` leaves the tracked admin harness calling emulator APIs that the new bootstrap already owns.

Existing `loadAuth()` / `loadFirestore()` callers already `await` those functions, including `src/lib/userAuth.js`, `src/lib/adminAuth.js`, `src/lib/userProfile.js`, and `src/lib/analytics.js`. The async change is compatible with those already-tracked callers.

`src/lib/head.js` already consumes `describeRoute()` / `seoFor()`. Updating `meta.js` and `seo.js` is sufficient for client-side student titles. No `head.js` change is required.

Local student QA files also import the new bootstrap and `student.css`, but they are not part of the production entry and are excluded from this release set.

---

## 7. Proposed commit message

```
Add Student Experience 2.0 dashboard, notes, exams, and practice

Release the signed-in student routes, bookmarks, owner Firestore rules,
and E2E-only Firebase emulator bootstrap without unrelated reports or
collector-test changes.
```

This message is proposed only. No commit was created.

---

## 8. Release risks

1. **Partial staging.** Omitting any proposed file can break the production build or bookmark/runtime wiring. Use the explicit 41-path list only.
2. **Collector tests remain inconsistent with the released rules.** HEAD collector tests assert that production `firestore.rules` no longer mention ingest collections. The deployed rules restore those live ingest matches. Leaving the collector-test edits unstaged preserves unrelated collector work, and a later collector-test run against the committed rules can fail until those test updates are released separately.
3. **Local QA tooling stays untracked.** The production release does not need `e2e/student-qa*` or the student emulator scripts. Local authenticated QA reproduction will still depend on those untracked files remaining available on this machine.
4. **Reports with the emulator password must stay out of git.** `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`, `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md`, `scripts/seed-student-emulator.mjs`, and `scripts/verify-student-emulator-qa.mjs` contain the local emulator password.
5. **CRLF warnings.** `git diff` printed LF/CRLF warnings for several working-copy files. That is not a staging blocker.
6. **Frontend is not live yet.** This preparation does not deploy. After a later scoped commit and push, Vercel still needs a production build with production `VITE_FIREBASE_*` values.
7. **`src/lib/ingest.js` still imports missing `getStagingApp`.** That latent admin-ingest defect is outside the student route graph and is not part of this release set.
8. **Working tree remains mixed after a scoped commit.** Unrelated reports, screenshots, collector tests, backups, and this preparation report must stay unstaged.

---

## 9. Safety confirmation

| Requirement | Result |
| --- | --- |
| Every modified file inspected | Yes. 25 modified tracked files |
| Every untracked file inspected | Yes. 157 untracked files |
| Dependencies verified | Yes. Proposed set plus already-tracked modules |
| Unrelated working-tree changes preserved | Yes. Nothing was reverted or deleted |
| `firestore.rules` hash verified | Yes. `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Files staged | No |
| Commit created | No |
| Push performed | No |
| `git add -A` used | No |
| Deploy performed | No |

---

## 10. Final verdict

### **READY FOR SCOPED STAGING**

The Student Experience 2.0 release can be staged later from the 41 explicit paths in section 4. Collector tests, reports, screenshots, env files, `dist/`, rules backups, local QA scripts, and emulator logs must remain unstaged.

This report is preparation only. Nothing was staged, committed, pushed, or deployed.
