# Student Experience 2.0 — Release Readiness Audit

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only audit. Source, Firestore rules, Firebase config, Vercel config, and git state were inspected. The only file created is this report.  
**References:** `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`

---

## Verdict

### **READY WITH BLOCKERS**

Student Experience 2.0 source, owner Firestore rules, and the emulator isolation suite are present in the working tree. The current rules preserve the Phase 2 owner architecture and add the later `preferences/academic` collection plus Phase 5/6 exam and practice field rules.

The next authorized activity is authenticated testing. That testing is still blocked on this machine until an approved Firebase rules target exists, because the local Vite app talks to production project `jntuh-notes-6ef74` and the Student Experience rules are undeployed.

Production release is also blocked. Signed-in browser journeys have not been tested, the working tree is uncommitted and mixed with unrelated reports and screenshots, and a frontend deploy before rules would leave signed-in students on permission-denied reads and writes.

---

## 1. Git status inventory

| Item | Value |
| --- | --- |
| Branch | `main` |
| HEAD | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| HEAD subject | `Update brand and branch labels to include AIDS` |
| Tracking | `main...origin/main` at the same SHA |
| Remote | `https://github.com/jagadishnaikoti-tech/JNTUH-Notes.git` |
| Staged files | None |
| Modified tracked files | 16 |
| Tracked diff | 568 insertions, 8 deletions |
| Working tree | Dirty |
| This audit | No stage, commit, push, deploy, reset, stash, or discard |

### Modified tracked files

Every currently modified tracked file belongs to Student Experience 2.0. No unrelated tracked source change is present.

| Status | File | Student Experience role |
| --- | --- | --- |
| `M` | `firestore.rules` | Owner student subcollections and field validation |
| `M` | `public/robots.txt` | Disallow `/dashboard`, `/notes`, `/exams`, `/practice` |
| `M` | `scripts/gen-seo.mjs` | Student route documents kept out of the sitemap |
| `M` | `src/App.jsx` | Protected student routes, bookmarks provider, activity tracker |
| `M` | `src/components/AuthNav.jsx` | Signed-in student links |
| `M` | `src/components/DocumentCard.jsx` | Save PDF button and catalog context |
| `M` | `src/components/FileTree.jsx` | Pass `groupId` / `folderId` into document cards |
| `M` | `src/components/PdfViewer.jsx` | Save PDF in preview |
| `M` | `src/components/Sidebar.jsx` | Signed-in student navigation |
| `M` | `src/lib/meta.js` | Student route metadata |
| `M` | `src/lib/seo.js` | Student titles, breadcrumbs, `noindex` |
| `M` | `src/main.jsx` | Import `src/styles/student.css` |
| `M` | `src/pages/Account.jsx` | Links to student feature pages |
| `M` | `src/pages/QuestionsPage.jsx` | Save PDF on question sets |
| `M` | `src/pages/SearchPage.jsx` | Save PDF and search-open activity marker |
| `M` | `src/pages/SubjectPage.jsx` | Preview catalog context for bookmarks |

`git diff --name-only HEAD` returned only those 16 paths. Unchanged in the working tree: `src/lib/firebase.js`, `vercel.json`, `package.json`, `.env.example`, `firebase.json`, `.firebaserc`, `firestore.indexes.json`.

### Untracked Student Experience source and tests

- `scripts/test-student-data-rules.mjs`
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

- `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`
- `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`
- `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`
- `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`

`.env.local` is git-ignored through `*.local` and does not appear in `git status`.

---

## 2. Student Experience source-file inventory

Release-relevant application files are the 16 modified tracked files plus the 24 untracked source/test files listed above.

| Area | Files |
| --- | --- |
| Security | `firestore.rules`, `scripts/test-student-data-rules.mjs` |
| Data services | `src/lib/studentDb.js`, `studentBookmarks.js`, `studentNotes.js`, `studentExams.js`, `studentProgress.js`, `studentPractice.js`, `studentActivity.js`, `studentPreferences.js`, `studentCatalog.js`, `studentData.js`, `studentTime.js`, `practiceTimer.js`, `pyqCatalog.js`, `useStudentDashboard.js` |
| Student UI | `src/pages/Dashboard.jsx`, `Notes.jsx`, `Exams.jsx`, `Practice.jsx`, `PracticeSession.jsx`, `src/components/BookmarkButton.jsx`, `StudentActivityTracker.jsx`, `src/context/BookmarksContext.jsx`, `src/styles/student.css` |
| Existing screens wired for bookmarks/activity | `DocumentCard.jsx`, `FileTree.jsx`, `PdfViewer.jsx`, `SubjectPage.jsx`, `SearchPage.jsx`, `QuestionsPage.jsx` |
| Navigation and routes | `App.jsx`, `Sidebar.jsx`, `AuthNav.jsx`, `Account.jsx`, `main.jsx` |
| SEO | `meta.js`, `seo.js`, `gen-seo.mjs`, `robots.txt` |

Protected routes currently present in `src/App.jsx`: `/dashboard`, `/notes`, `/exams`, `/practice`, `/practice/session/:sessionId`.

`src/lib/studentDb.js` resolves `uid` from Firebase Auth `currentUser`. Callers do not pass a uid.

Runtime files required by Student Experience and unchanged in this tree:

- `src/lib/firebase.js`
- `src/context/AuthContext.jsx`
- `src/components/ProtectedRoute.jsx`
- `vercel.json`
- `firebase.json`
- `.firebaserc`
- `package.json`
- `firestore.indexes.json`

`package.json` has no unit-test script. The Student Experience automated suite is `scripts/test-student-data-rules.mjs`.

---

## 3. Unrelated changes, reports, and screenshots

No unrelated tracked modifications were found.

Unrelated untracked items from earlier campaigns remain in the working tree. A later Student Experience commit must leave them untracked. `git add -A` would include them.

**Dark/light mode**

- `DARK_LIGHT_MODE_AUDIT.md`
- `DARK_LIGHT_MODE_FINAL_REVIEW.md`
- `DARK_LIGHT_MODE_FIX_REPORT.md`
- `DARK_LIGHT_MODE_PHASE_4_REPORT.md`
- `DARK_LIGHT_MODE_PRODUCTION_QA.md`
- `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/` (12 PNG files)
- `DARK_LIGHT_MODE_TEST_REPORT.md`
- `DARK_LIGHT_MODE_VISUAL_QA_REPORT.md`
- `theme-test-screenshots/` (root PNGs plus `phase5/` PNGs)

**Google auth**

- `GOOGLE_AUTH_ERROR_DIAGNOSIS.md`
- `GOOGLE_AUTH_FINAL_REVIEW.md`
- `GOOGLE_AUTH_PHASE_1_AUDIT.md`
- `GOOGLE_AUTH_PHASE_3_REPORT.md`
- `GOOGLE_AUTH_PHASE_3_1_REVIEW.md`
- `GOOGLE_AUTH_PHASE_4_TEST_REPORT.md`
- `GOOGLE_AUTH_PHASE_7_REPORT.md`
- `GOOGLE_AUTH_PHASE_8_FINAL_GIT_REVIEW.md`
- `GOOGLE_AUTH_PHASE_10_DEPLOYMENT_STATUS.md`
- `GOOGLE_AUTH_PHASE_12_CSP_FIX_REPORT.md`
- `GOOGLE_AUTH_PHASE_14_DEPLOYMENT_REPORT.md`
- `GOOGLE_AUTH_PRODUCTION_DIAGNOSIS.md`

**PDF download auth**

- `PDF_DOWNLOAD_AUTH_PHASE_1_AUDIT.md`
- `PDF_DOWNLOAD_AUTH_PHASE_2_REPORT.md`
- `PDF_DOWNLOAD_AUTH_PHASE_3_QA_REPORT.md`
- `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/` (10 PNG files)
- `PDF_DOWNLOAD_AUTH_PHASE_4_FINAL_REVIEW.md`
- `PDF_DOWNLOAD_AUTH_PHASE_7_DEPLOYMENT_REPORT.md`

**PDF preview**

- `PDF_PREVIEW_PHASE_1_AUDIT.md`
- `PDF_PREVIEW_PHASE_2_REPORT.md`
- `PDF_PREVIEW_PHASE_2_SCREENSHOTS/` (2 PNG files)
- `PDF_PREVIEW_PHASE_3_QA_REPORT.md`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/` (8 PNG files)
- `PDF_PREVIEW_PHASE_4_FINAL_REVIEW.md`
- `PDF_PREVIEW_PHASE_7_DEPLOYMENT_REPORT.md`
- `PDF_PREVIEW_PHASE_8_PRODUCTION_QA.md`
- `PDF_PREVIEW_PHASE_8_SCREENSHOTS/` (5 PNG files)

**Responsive / mobile**

- `MOBILE_HEADER_FIX_REPORT.md`
- `MOBILE_HERO_IMAGE_SEARCH_FIX_REPORT.md`
- `MOBILE_OVERFLOW_FIX_REPORT.md`
- `MOBILE_VERTICAL_GAP_FIX_REPORT.md`
- `MOBILE_VERTICAL_GAP_INVESTIGATION.md`
- `RESPONSIVE_REMAINING_BUGS.md`
- `RESPONSIVE_UI_AUDIT_REPORT.md`
- `RESPONSIVE_UI_FIX_REPORT.md`
- `RESPONSIVE_UI_TEST_REPORT.md`
- `RESPONSIVE_VISUAL_QA_REPORT.md`

These artifacts are pre-existing relative to the Student Experience release. They are not part of the Student Experience source inventory.

---

## 4. Firestore security review

### Phase 2 architecture

Phase 2 stored private study data under:

```
users/{uid}
  bookmarks/{fileId}
  notes/{noteId}
  exams/{examId}
  progress/{fileId}
  practiceSessions/{sessionId}
  activity/{fileId}
```

Required properties from `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`:

- `{uid}` is the Firebase Auth uid. Services never accept a caller-supplied uid.
- Resource references use catalog `fileId` / `folderId`. Drive URLs are not stored.
- Parent `users/{uid}` keeps owner read and admin-only write.
- Admin custom claims do not open another student's subcollections.
- There is no recursive `/{document=**}` grant.
- Owner checks use `request.auth.uid == uid`.

Phase 3 added `users/{uid}/preferences/academic` because the parent profile document remains admin-write-only. Phases 5 and 6 tightened exam and practice fields.

### Current local `firestore.rules`

The working-tree file still follows that owner model and extends it.

| Path | Current rule |
| --- | --- |
| `users/{uid}` | Owner read; admin-only write |
| `users/{uid}/preferences/{prefId}` | Owner only, and only `prefId == 'academic'`; year 1–4 or null; semester 1, 2, or null |
| `users/{uid}/bookmarks/{bookmarkId}` | Owner only; document id must equal `fileId`; Drive-style ids; extra URL fields rejected by `keys().hasOnly(...)` |
| `users/{uid}/notes/{noteId}` | Owner only; private body ≤4000; page refs require file + page 1–5000 |
| `users/{uid}/exams/{examId}` | Owner only; `Asia/Kolkata`; `examDate` `YYYY-MM-DD`; `examTime` required `HH:mm` |
| `users/{uid}/progress/{progressId}` | Owner only; document id must equal `fileId`; status `opened` or `done` |
| `users/{uid}/practiceSessions/{sessionId}` | Owner only; `mode == 'pdf'`; `startedAt` immutable; completed/abandoned cannot reopen |
| `users/{uid}/activity/{activityId}` | Owner only; document id must equal `fileId`; action `view`, `open`, or `download` |
| Analytics, channels, settings | Existing admin/public contract preserved |
| Everything else | Denied by default |

`isOwner(uid)` requires `isSignedIn() && request.auth.uid == uid`. Student subcollection matches use `isOwner(uid)` only. `isAdmin()` is not a bypass for those paths.

HEAD / committed `firestore.rules` still has the pre-Student-Experience contract:

```
match /users/{uid} {
  allow read: if isSignedIn() && request.auth.uid == uid;
  allow write: if isAdmin();
}
```

That committed file has no student subcollection matches. Until the working-tree rules are published, production Firestore denies the new student collections by default.

This audit did not read the live Firebase console ruleset. Committed HEAD rules are the last known repository contract. Live production rules should be confirmed in the console before any publish.

### Comparison with Phase 2

| Topic | Finding |
| --- | --- |
| Isolation model | Unchanged: path UID ownership, admin claim does not open student records |
| Six Phase 2 collections | Present, owner-scoped, field-validated |
| Preferences | Later approved addition, not a Phase 2 collection |
| Drive URLs | Bookmark whitelist still rejects extra URL fields |
| Exam time | Phase 2 allowed `examTime` as `HH:mm` or `""`. Current rules require non-empty `HH:mm` |
| Exam subject | Phase 2 listed subject as optional. Current rules require non-empty `subject` |
| Practice fields | Current rules accept `plannedDurationSec` and `selfAssessment`. Answers remain rejected |
| Parent profile | Still owner-read, admin-write |
| Wildcard grant | Still absent |

Residual rule gaps carried from Phase 7:

- Practice create does not require `status == "in-progress"` or `plannedDurationSec`.
- `selfScore` / `selfScoreMax` may be numeric or null.
- These are validation gaps. They are not owner-isolation failures.

### Intended deployment file

The production student-app rules file is **`firestore.rules`**.

- `firebase.json` deploys `"rules": "firestore.rules"` and `"indexes": "firestore.indexes.json"`.
- `firebase.e2e.json` also points the emulator at `firestore.rules`.
- `package.json` script `deploy:rules` runs `firebase deploy --only firestore:rules,firestore:indexes`.
- `.firebaserc` production alias is `jntuh-notes-6ef74`.
- `docs/AUTH.md` documents `npm run deploy:rules` or `firebase deploy --only firestore:rules --project jntuh-notes-6ef74`.
- `docs/ADMIN_SETUP.md` documents `firebase use jntuh-notes-6ef74` then `npm run deploy:rules`.

Do **not** deploy `firestore.staging.rules`. That file belongs to collector project `jntuh-notes-staging`, is selected by `firebase.staging.json`, and contains no student collection matches. `firestore.staging.indexes.json` is also a staging artifact.

Collector docs mention `npm run deploy:rules:staging`. That script is not defined in root `package.json`. Staging deploy, if ever needed for the collector, is a separate project action and is not the Student Experience production path.

`firestore.indexes.json` is currently empty (`indexes: []`, `fieldOverrides: []`). Owner lists are read as whole subcollections and sorted in the client. Current student queries do not require a new composite index.

---

## 5. Emulator test coverage

Phase 7 recorded:

```
firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"
```

Result then: **90/90 PASS**. This audit reviewed the current suite source and did not re-execute the emulator. The current file still contains 90 `expectOk` / `expectDenied` assertions: 7 collections × 7 isolation checks, plus list, update, delete, validation, and admin/public preservation checks.

Identities in the suite:

- Unauthenticated emulator client
- `student-a`
- `student-b`
- `admin-1` with `admin: true`

The suite refuses to run unless the project id starts with `demo-`.

### Six Phase 2 student-owned collections

| Collection | Create/read own | Student B read/write denied | Unauthenticated read/write denied | Admin read denied | List isolation |
| --- | --- | --- | --- | --- | --- |
| `bookmarks` | Yes | Yes | Yes | Yes | Student A list allowed; Student B and unauthenticated list denied |
| `notes` | Yes | Yes | Yes | Yes | Student A list allowed; Student B and unauthenticated list denied |
| `exams` | Yes | Yes | Yes | Yes | Student A list allowed; Student B and unauthenticated list denied |
| `progress` | Yes | Yes | Yes | Yes | Document checks only |
| `practiceSessions` | Yes | Yes | Yes | Yes | Student A list allowed; Student B and unauthenticated list denied |
| `activity` | Yes | Yes | Yes | Yes | Document checks only |

**Conclusion:** the current emulator tests cover all six Phase 2 student-owned collections for document-level owner isolation. They also cover the later `preferences/academic` collection with the same create/read isolation loop.

Additional covered behavior:

- Note update ownership
- Bookmark delete ownership and recreate after delete
- Validation rejects for extra bookmark URL, note page `0`, oversized note body, non-Kolkata timezone, empty exam subject, empty exam time, oversized venue, invalid preference year, stored practice answers, invalid self-assessment
- Completed practice sessions cannot be reopened
- Student writes to channels, settings, analyticsDaily, and parent profile documents are denied
- Admin/public channel and settings behavior still works
- Student B cannot read Student A's parent profile

Coverage gaps in the current suite:

- List denial is not asserted for `progress`, `activity`, or `preferences`
- Admin write denial on student subcollections is not asserted; admin read denial is asserted
- `startedAt` immutability on practice updates is in the rules and is not a dedicated assertion
- Practice create accepting `completed` or omitting `plannedDurationSec` is not asserted
- These tests use emulator identities only. They do not replace signed-in browser testing

---

## 6. Authenticated test gaps

Phases 3–7 left signed-in browser work blocked because no student credentials were available. Phase 7 verdict was **FINAL QA PASS WITH ISSUES**. Guest redirects and public regression passed. This audit did not create accounts or sign in.

Remaining authenticated browser tests:

1. Student A dashboard load, empty states, year/semester save, and refresh persistence.
2. Bookmark save from subject, search, questions, and preview; duplicate prevention; remove from dashboard and preview; dashboard list refresh.
3. Notes create, edit, PDF association, manual page number, delete confirmation, and owner-only visibility.
4. Exam create, edit, delete, upcoming/past classification, Asia/Kolkata countdown, and dashboard upcoming exam.
5. Practice catalog display while signed in, start, timestamp timer after refresh, resume, finish, optional self-assessment, history, and dashboard stats.
6. Cross-feature reopen of saved PDFs, linked notes, and original practice papers.
7. Student A vs Student B isolation in the live UI, including opening Student A's practice session URL as Student B.
8. Admin account still unable to read another student's private records through the app or direct Firestore access.
9. Completing Google sign-in, then repeating the student journeys from that session.
10. Admin dashboard after a real admin login, to confirm student rules did not break admin tools.
11. Production persistence after rules publish: refresh, sign-out/sign-in, and guest denial.

The Phase 7 authenticated manual checklist remains the required script for those tests.

Local conditions that keep those tests blocked:

- `.env.local` sets `VITE_FIREBASE_PROJECT_ID=jntuh-notes-6ef74` and `VITE_FIREBASE_AUTH_DOMAIN=jntuh-notes-6ef74.firebaseapp.com`.
- `src/lib/firebase.js` reads `VITE_FIREBASE_*` and initializes the normal Firebase app. It does not call `connectFirestoreEmulator`.
- Emulator wiring exists in `scripts/test-student-data-rules.mjs` and `e2e/harness-main.jsx`. The Vite student app does not use that harness.
- Local rules are undeployed. Authenticated testing against the current local app will talk to production Firebase. Until production rules are published, student reads and writes are expected to fail with permission-denied.

---

## 7. Firebase deployment requirements

| Item | Finding |
| --- | --- |
| Production Firebase project | `jntuh-notes-6ef74` |
| Production rules file | `firestore.rules` |
| Production indexes file | `firestore.indexes.json` (empty) |
| Production CLI config | `firebase.json` + `.firebaserc` alias `production` |
| Emulator config | `firebase.e2e.json`, demo project `demo-jntuh-notes` |
| Staging collector project | `jntuh-notes-staging` via `firebase.staging.json`, `firestore.staging.rules`, `firestore.staging.indexes.json` |
| Client config source | `VITE_FIREBASE_*` in `.env.local` or Vercel environment variables |
| Separate student development Firebase app | Not present |

The project has three Firebase-related configurations:

1. Production student/admin app: `jntuh-notes-6ef74`, rules file `firestore.rules`.
2. Collector staging project: `jntuh-notes-staging`, rules file `firestore.staging.rules`. This is not a student development project.
3. Local emulator: `demo-jntuh-notes` through `firebase.e2e.json`. The Vite app is not pointed at it.

There is no separate development Firebase web config for Student Experience. Local `.env.local` currently names the production project. `.env.example` documents the same `VITE_FIREBASE_*` keys for local or Vercel use.

Deployment requirements before production student writes can work:

1. Confirm the Firebase CLI is targeting `jntuh-notes-6ef74`, not staging.
2. Publish working-tree **`firestore.rules`** only after explicit approval. `npm run deploy:rules` has no `--project` flag and depends on the active CLI project / `.firebaserc`.
3. Keep analytics, channels, settings, and parent `users/{uid}` rules intact.
4. Keep `firestore.staging.rules` off the production project.
5. After publish, verify Student A, Student B, admin, and guest behavior.
6. Publish rules before signed-in students are expected to use the new pages. Publishing rules first is backward compatible with the current production frontend, because that frontend does not read or write the student subcollections.

This audit did not change Firebase configuration and did not deploy.

---

## 8. Vercel deployment requirements

| Item | Finding |
| --- | --- |
| Hosting config | `vercel.json` |
| SPA rewrite | `/(.*) -> /index.html` |
| `cleanUrls` | `true` |
| CSP | Allows Firebase Auth/Firestore endpoints and auth domain `jntuh-notes-6ef74.firebaseapp.com` |
| Canonical site | `https://jntuh-notes.vercel.app` |
| Current branch | `main`, matching `origin/main` at `862adf8` |
| Intended production branch | `main` / `origin/main` |

`vercel.json` does not name a production branch. Historical production reports use `https://jntuh-notes.vercel.app`. `PRODUCTION_ROUTING_FAILURE_INVESTIGATION.md` identifies the production-connected branch as `origin/main`. Treat **`main`** as the intended production branch unless the Vercel project settings say otherwise. Those dashboard settings were not opened in this audit.

Vercel build command is the project `npm run build` (`vite build && node scripts/gen-seo.mjs`) unless overridden in the Vercel dashboard. Production Firebase keys must already exist as Vercel `VITE_FIREBASE_*` variables. Vite bakes those values into the client bundle. `.env.local` is git-ignored and is not a Vercel deploy artifact.

A push to `main` is the historical production trigger. This audit did not push.

---

## 9. Risks and blockers

| Risk | Severity | Notes |
| --- | --- | --- |
| Authenticated browser tests not done | Blocker | Signed-in dashboard, bookmarks, notes, exams, practice, and live isolation remain unverified |
| Local rules undeployed | Blocker | Signed-in student data operations fail on the current production project |
| No approved non-production student Firebase project | Blocker | Authenticated testing on this local app currently implies production Firebase |
| Local `.env.local` points at production Firebase | High | Local sign-in testing or a premature rules publish would affect production data |
| Dirty mixed working tree | High | A broad add/commit could include unrelated reports and screenshots |
| Frontend deployed before rules | High | New pages would load, then fail on Firestore permission-denied |
| Rules deployed from the wrong config | High | `firebase.staging.json` / `firestore.staging.rules` must stay off the student app |
| Vercel env mismatch | High | Build must receive production `VITE_FIREBASE_*` values; this audit did not open the Vercel dashboard |
| Live Firebase ruleset not re-read | High | Console rules could differ from committed HEAD rules |
| Client not wired to the emulator | Medium | Local signed-in QA cannot use the passing emulator rules without a separate approved test setup |
| Practice start race | Medium | `startPracticeSession` lists then writes without a transaction, as recorded in Phase 7 |
| Residual practice create-rule gaps | Low | Not owner-isolation failures |
| Empty indexes file | Low | Acceptable for current client-side sorting |
| `deploy:rules` has no `--project` flag | Medium | Relies on the active Firebase CLI project |
| `deploy:rules:staging` documented but undefined | Low | Staging only; irrelevant to student production if the production config is used |

Phase 7 build and whitespace results were **PASS** (`npm run build`, `git diff --check`, emulator 90/90). This audit did not rebuild and did not re-run the emulator.

---

## 10. Ordered release checklist

1. Keep the tree read-only until a release owner approves the next step.
2. Re-run `npm run build`, `git diff --check`, and the Firestore emulator rules suite on the release candidate.
3. Provision two authorized student test accounts and, if needed, an admin account. Use provided credentials only.
4. Choose the authenticated test target:
   - Preferred: a dedicated non-production Firebase project with working-tree `firestore.rules` published there, and a local/Vite config pointed at that project.
   - If production must be used, publish `firestore.rules` to `jntuh-notes-6ef74` only after explicit approval and after confirming the CLI project and the current console ruleset.
5. Run the Phase 7 authenticated checklist for Student A, then Student A vs Student B isolation, then admin denial of private student records.
6. Recheck guest redirects, public browsing, download/save gates, sign-in, Google sign-in completion, and admin login.
7. Prepare a scoped commit containing only Student Experience source, `firestore.rules`, the emulator test, and intended reports. Leave unrelated reports and screenshots untracked. Do not use `git add -A`.
8. Push to `main` only after approval. Confirm the Vercel production deploy for that commit on `https://jntuh-notes.vercel.app`.
9. If rules were not published before the frontend, publish `firestore.rules` to `jntuh-notes-6ef74` immediately after the approved frontend deploy, then re-test signed-in writes.
10. Confirm production `/dashboard`, `/notes`, `/exams`, and `/practice` remain `noindex` and robots-disallowed, and that guest users still cannot read student data.
11. Keep a rollback note: previous production rules and the previous Vercel production deployment SHA.

---

## 11. Blockers

1. Authorized authenticated browser testing has not been completed.
2. Student Experience Firestore rules are local and undeployed.
3. Authenticated testing on the current local app has no isolated Firebase target; `.env.local` points at production.
4. The working tree is uncommitted and mixed with unrelated artifacts.
5. Production Vercel environment variables and the live published ruleset were not re-verified in their dashboards during this audit.

---

## Final verdict

### **READY WITH BLOCKERS**
