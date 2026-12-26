# Student Experience 2.0 — Final Pre-Commit Code Review

**Project:** JNTUH Notes  
**Review date:** 2026-12-19  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Mode:** Read-only review of staged content. No files were modified except this report. Nothing was committed, pushed, or deployed. The report itself is unstaged.

---

## 1. Review date and branch

- Date: 2026-12-19
- Branch: `main`

## 2. HEAD hash

`862adf8962c5451c1c42ecedbeab54da1efda75c`

## 3. Staged file count

Exactly **41** files are staged.

`git diff --cached --stat` reported 41 files, 4829 insertions, and 21 deletions.

`git diff --cached --find-renames --name-status` showed 18 modifications and 23 additions. There were no deletions and no renames.

The working tree matches the index for every staged path. `git diff --name-only` against those paths returned no files.

## 4. Confirmation of approved staging scope

The staged state matched the required preconditions, so the review continued.

| Check | Result |
| --- | --- |
| Current branch | `main` |
| HEAD | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| Staged file count | 41 |
| Unexpected staged files | None |
| `git diff --cached --check` | Passed, exit code 0 |
| Unstaged changes on staged paths | None |

Staged paths:

1. `e2e/harness-main.jsx`
2. `firestore.rules`
3. `public/robots.txt`
4. `scripts/gen-seo.mjs`
5. `src/App.jsx`
6. `src/components/AuthNav.jsx`
7. `src/components/BookmarkButton.jsx`
8. `src/components/DocumentCard.jsx`
9. `src/components/FileTree.jsx`
10. `src/components/PdfViewer.jsx`
11. `src/components/Sidebar.jsx`
12. `src/components/StudentActivityTracker.jsx`
13. `src/context/BookmarksContext.jsx`
14. `src/lib/firebase.js`
15. `src/lib/meta.js`
16. `src/lib/practiceTimer.js`
17. `src/lib/pyqCatalog.js`
18. `src/lib/seo.js`
19. `src/lib/studentActivity.js`
20. `src/lib/studentBookmarks.js`
21. `src/lib/studentCatalog.js`
22. `src/lib/studentData.js`
23. `src/lib/studentDb.js`
24. `src/lib/studentExams.js`
25. `src/lib/studentNotes.js`
26. `src/lib/studentPractice.js`
27. `src/lib/studentPreferences.js`
28. `src/lib/studentProgress.js`
29. `src/lib/studentTime.js`
30. `src/lib/useStudentDashboard.js`
31. `src/main.jsx`
32. `src/pages/Account.jsx`
33. `src/pages/Dashboard.jsx`
34. `src/pages/Exams.jsx`
35. `src/pages/Notes.jsx`
36. `src/pages/Practice.jsx`
37. `src/pages/PracticeSession.jsx`
38. `src/pages/QuestionsPage.jsx`
39. `src/pages/SearchPage.jsx`
40. `src/pages/SubjectPage.jsx`
41. `src/styles/student.css`

These paths match the approved Student Experience 2.0 release list. Unrelated collector test edits, QA scripts, rules backups, screenshots, and earlier reports remain unstaged.

## 5. Firestore rules hash verification

The staged index blob for `firestore.rules` was hashed directly with `git cat-file blob :firestore.rules`.

| Source | SHA-256 |
| --- | --- |
| Staged `firestore.rules` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Working-tree `firestore.rules` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Required hash | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |

Both hashes match. The staged file is 24298 bytes and uses LF line endings.

A previously recorded production deployment report states that this same hash was published to `jntuh-notes-6ef74`. This review did not re-fetch the live production ruleset.

`HEAD` still contains the older git rules. Those older rules do not include alerts, ingest collections, or student subcollections, and they allow administrator channel deletion. The staged rules match the already published production rules rather than the older git copy.

## 6. Findings grouped by severity

### Critical

None.

### High

None.

### Medium

1. **Student Firestore rules tests were not re-executed against a freshly loaded emulator in this review.**  
   The available script `scripts/test-student-data-rules.mjs` is untracked, refuses non-`demo-` projects, and clears emulator documents before testing. The local Firestore emulator on `127.0.0.1:8080` started at `2026-12-19T12:45:41+05:30`, while `firestore.rules` was last written at `2026-12-19T13:53:16+05:30`. That running emulator may still be serving rules loaded at startup. Running the script would also wipe the local QA data used by the processes already listening on 8080, 9099, 4400, and 5175. Those processes were left running. Isolation therefore rests on staged source review, the matching rules hash, and previously recorded emulator results, not on a fresh test run in this review.

### Low

1. **Study progress is stored and displayed, but no screen calls `saveProgress`.**  
   The dashboard only shows progress that already exists and states that opening a PDF does not mark it complete. This is an unused feature path, not a false completion claim.

2. **Practice `startedAt` is written with the client clock (`Timestamp.now()`), while `createdAt` and `updatedAt` use server timestamps.**  
   Rules require `startedAt` to be a timestamp. They do not require it to equal `request.time`. Elapsed time is derived from that stored instant.

3. **Exam rules validate `examDate`, `examTime`, `timeZone`, and `startsAt` separately.**  
   They do not require `startsAt` to equal the Asia/Kolkata conversion of the stored date and time. The official client writes a consistent pair. A crafted owner write could store a mismatched instant. Countdown labels prefer the stored `startsAt`.

4. **Exam date rules accept the `YYYY-MM-DD` pattern without calendar validation.**  
   The client rejects impossible dates such as 31 February. Rules do not.

5. **Two browser tabs could both create an in-progress practice session.**  
   The client checks for an existing in-progress session before create, but the check is not transactional. Resume uses the first in-progress session returned by the list.

6. **`/practice/session/:sessionId` has no dedicated prerendered HTML file.**  
   `describeRoute` maps `/practice/...` to the noindex practice metadata. `vercel.json` rewrites unknown paths to `/index.html`. Direct loads therefore depend on the SPA rewrite. The build also writes a noindex `404.html` fallback.

7. **Several exported helpers are unused by the current screens:** `getActivePracticeSession`, `removePracticeSession`, `getPyqPaper`, `getBookmark`, `getNote`, `getExam`, `getProgress`, and `removeProgress`.  
   Practice history has no delete control. This is unused code, not a broken import.

8. **`studentPreferences.js` still comments that the parent profile remains admin-write-only.**  
   Staged profile rules allow the owner to create and update their own profile. The preferences module itself writes only `users/{uid}/preferences/academic`.

9. **Bookmark and activity writes accept an empty `folderId`.**  
   Rules allow `''` or a resource id. Subject links are resolved from the local catalog when possible.

## 7. Security review findings

Staged paths were scanned for private keys, service-account material, hardcoded passwords, and credential-like assignments. No service-account JSON, private key, or test password was found in the 41 staged files.

The staged Firebase client still reads public web configuration from Vite environment variables. The production bundle contains the production project id `jntuh-notes-6ef74`. That web project identifier is public client configuration. No secret value is reproduced here.

The production bundle scan found:

| Pattern | Production `dist` result |
| --- | --- |
| `demo-jntuh-notes` | Absent |
| `127.0.0.1` | Absent from the app chunk |
| Emulator ports `8080` and `9099` | Absent from the app chunk |
| `__jntuhFirebaseEmulators` | Absent from the app chunk |
| `jntuh-notes-6ef74` | Present in the app chunk |

`connectAuthEmulator` and `connectFirestoreEmulator` remain in Firebase SDK vendor chunks. Those are SDK API names, not a connection to a local emulator. The app chunk does not contain the demo project id or emulator hosts.

Student notes and exam instructions are rendered as React text. No staged student screen uses `dangerouslySetInnerHTML`. Note bodies are not copied into analytics by the student data modules.

Guest redirects use `/signin?next=` with the current path encoded. Post-sign-in navigation goes through `safeNext()`, which accepts only same-origin absolute paths and rejects protocol-relative URLs, backslashes, and control characters.

`ProtectedRoute` is a UX guard. It waits for auth loading, then sends guests to sign-in. It is not treated as the data-security boundary. Firestore rules are.

No staged student module logs note bodies, exam notes, or other private student records.

No recursive Firestore wildcard grants access under `users/{uid}`. Unmatched paths remain denied by default.

## 8. Authentication and authorization review

### Routes

Protected student routes:

- `/dashboard`
- `/notes`
- `/exams`
- `/practice`
- `/practice/session/:sessionId`

`/account` remains protected. Guests who open a protected route are sent to `/signin?next=` with the requested path preserved. After sign-in, `SignIn` and `SignUp` pass `next` through `safeNext()`.

Sidebar and account-menu student links render only in the signed-in branches. Guest sidebar account UI still shows sign-in and create-account actions.

### Firestore ownership

Client helpers resolve the signed-in uid themselves. Callers do not pass a uid. Reads and writes target:

- `users/{uid}/preferences/academic`
- `users/{uid}/bookmarks/{fileId}`
- `users/{uid}/notes/{noteId}`
- `users/{uid}/exams/{examId}`
- `users/{uid}/progress/{fileId}`
- `users/{uid}/practiceSessions/{sessionId}`
- `users/{uid}/activity/{fileId}`

Every student subcollection `allow` is keyed by `isOwner(uid)`. An admin claim does not open another student's notes, bookmarks, exams, progress, practice sessions, or activity.

Parent profile rules:

- Owner or admin may read `users/{uid}`.
- Owner may create and update a validated profile.
- Delete is denied.
- Admin may write the parent profile document.

Admin profile read does not extend to the private subcollections.

### Existing production permissions

Staged rules retain:

- Anonymous create-only validated analytics events, admin read, no update or delete.
- Admin-only analytics daily reads, client writes denied.
- Public read of active channels, admin create and update, delete denied.
- Public read of published alerts, admin validated writes, delete denied.
- Admin read of ingest items, admin review updates only, client create and delete denied.
- Admin read of ingest runs and source health, client writes denied.
- Public read of `settings/public`, admin write.

These match the production rules published earlier on 2026-12-19, including the channel-delete denial. They differ from `HEAD`, which is expected because `HEAD` does not yet contain the published production rules.

## 9. Feature and integration review

### Bookmarks and PDF integration

`BookmarkButton` is wired on document cards, search results, question-set rows, and the PDF preview. `FileTree` and `SubjectPage` pass `groupId` and `folderId` into the card. Guests see a sign-in link that preserves the current path. Signed-in users save and remove through `BookmarksContext`. The context keeps one in-memory id set and updates it only after a successful write. `saveBookmark` uses the catalog `fileId` as the document id, so a second save returns the existing record.

PDF preview remains available. Download controls still use `AuthDownloadLink`, so the existing sign-in-required download behavior is unchanged. Dashboard saved-PDF rows can preview a catalog file and remove the bookmark.

### Dashboard, notes, exams, and practice

Notes, exams, and practice support create or start, update or finish, and delete where the screen exposes it. Each screen has loading, empty, and error states with retry on load failure. Note, exam, and practice delete actions require a confirm step.

Exam forms require a date and a start time. Conversion uses Asia/Kolkata helpers and does not parse `YYYY-MM-DD` as UTC midnight. Countdown labels use the Kolkata calendar date and the stored start instant.

Practice is PDF-only. The arena, workspace, and session summary state that answers are not read and marks are not calculated. Finish stores `selfScore: null` and an optional self-assessment. The timer display refreshes every second, while elapsed time is derived from persisted timestamps. Resume uses the in-progress session route. Time-up leaves the session in progress until the student finishes or abandons it.

Dashboard sections cover academic preferences, continue studying, upcoming exams, recently viewed items, progress, saved PDFs, practice, and notes. Failed dashboard loads clear private data from local state and show a retry action.

### Firebase and emulator safety

Emulator connection requires all of:

- `import.meta.env.DEV`
- `import.meta.env.MODE === "e2e"`
- project id `demo-jntuh-notes`
- project id other than `jntuh-notes-6ef74`

`vite build` drops that path. The E2E harness refuses any project other than `demo-jntuh-notes` and refuses to start if the shared emulator gates are off. Existing lazy Firebase loading remains in place. `loadAuth` and `loadFirestore` are now async and still return the SDK module after the optional emulator connection.

### Navigation, SEO, and styling

Student routes are noindexed. Generated `dashboard`, `notes`, `exams`, `practice`, and `account` documents contain `noindex, follow`. The homepage remains `index, follow`. `robots.txt` disallows `/admin`, `/dashboard`, `/notes`, `/exams`, and `/practice`. The generated sitemap contains 66 URLs and excludes `/dashboard`, `/notes`, `/exams`, `/practice`, `/account`, and `/admin`.

`student.css` uses existing theme tokens. At `max-width: 820px`, the dashboard grid becomes one column and action buttons stretch to full width. This review did not re-run a visual browser pass.

## 10. Regression and build test results

### Tests executed in this review

| Check | Result |
| --- | --- |
| `git branch --show-current` | `main` |
| `git rev-parse HEAD` | `862adf8962c5451c1c42ecedbeab54da1efda75c` |
| `git status --short` | 41 staged paths; unrelated unstaged collector tests still present |
| `git diff --cached --check` | Passed, exit code 0 |
| `git diff --cached --stat` | 41 files changed |
| `git diff --cached --name-only` | 41 approved paths |
| `git diff --cached --find-renames --name-status` | 18 modified, 23 added, no deletions or renames |
| Staged `firestore.rules` SHA-256 | Matched `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| `npm run build` | Passed. Vite built 1697 modules. `gen-seo` wrote 81 route documents, a 66-URL sitemap, and `404.html`. |
| Production bundle emulator/demo scan | Demo project id and emulator hosts absent from the app chunk |
| Generated student-route robots tags | `noindex, follow` on dashboard, notes, exams, practice, and account |
| Generated sitemap private-route scan | Student, account, and admin routes excluded |

`npm run build` wrote gitignored `dist/` output only. It did not change Git state. After the build, the branch, HEAD, and 41 staged paths were unchanged.

### Previously recorded results, not re-run here

These results come from earlier reports. This review did not repeat them.

| Recorded result | Source |
| --- | --- |
| Authenticated emulator suite 31/31 | `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md` and `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md` |
| Student rules suite 90/90 | Same earlier reports |
| Production rules published hash matched the approved hash | `STUDENT_EXPERIENCE_2_PRODUCTION_FIRESTORE_DEPLOYMENT_REPORT.md` |
| Manual authenticated browser checklist reported PASS | `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md` |

## 11. Tests not executed

| Test | Why it was not executed |
| --- | --- |
| `scripts/test-student-data-rules.mjs` | The script is untracked and not part of the 41 staged files. It clears emulator data. The emulator already listening on port 8080 started before the current rules file mtime, so a run against that process would not reliably test the staged rules. Restarting or stopping the existing emulator and QA servers was outside this read-only review. |
| `scripts/verify-student-emulator-qa.mjs` | Untracked local QA script. Not part of the staged release. |
| Browser QA of dashboard, bookmarks, notes, exams, and practice | This review was a staged-code review. No new browser session was started. |
| Google OAuth | Not retested. Earlier reports also recorded that emulator Google sign-in was not successfully completed. |
| Live production frontend | The Student Experience frontend is not deployed by this review. |
| Live production rules re-fetch | Not repeated. The staged hash was verified locally. |
| Collector rule and safety tests | Unrelated unstaged collector work. Those files were left untouched. |
| Visual dark/light and mobile screenshot pass | Not repeated in this review. CSS was inspected for theme tokens and the 820px layout block only. |

## 12. Unstaged unrelated changes preserved

The following unrelated work remained unstaged and unmodified:

- `collector/tests/rules/collector.staging.rules.test.mjs`
- `collector/tests/rules/firestore.rules.test.mjs`
- `collector/tests/rules/ingest.e2e.rules.test.mjs`
- `collector/tests/rules/ingest.promotion.rules.test.mjs`
- `collector/tests/rules/staging.rules.test.mjs`
- `collector/tests/safety.test.mjs`
- `collector/tests/stagingDatabase.test.mjs`

Also preserved and unstaged:

- Earlier audit and QA reports
- `e2e/student-qa-main.jsx` and `e2e/student-qa.html`
- `scripts/seed-student-emulator.mjs`
- `scripts/test-student-data-rules.mjs`
- `scripts/verify-student-emulator-qa.mjs`
- `firestore.rules.candidate`
- `firestore.rules.production-live-backup`
- `firestore.rules.working-tree.bak`
- Local screenshot folders and unrelated historical reports

This report, `STUDENT_EXPERIENCE_2_FINAL_PRE_COMMIT_REVIEW_REPORT.md`, is the only new file from this review and is not staged.

Local processes left running:

- Firestore emulator on `127.0.0.1:8080`
- Auth emulator on `127.0.0.1:9099` and hub port `4400`
- Vite E2E server on `127.0.0.1:5175`

## 13. Final recommendation

The staged Student Experience 2.0 set is limited to the 41 approved files. The staged rules hash matches the required hash. Student records are owner-scoped. Guest routes redirect through a validated `next` parameter. Bookmarks, PDF preview, and sign-in-required downloads remain wired. Practice copy does not claim marks or automatic scoring. The production build succeeded, student routes are noindexed, and private routes are absent from the sitemap. No critical or high code defect was found in the staged content.

Warnings remain because this review did not re-run the student rules suite against a freshly loaded emulator, the student rules test script is not part of the commit, study progress has no writer in the UI, and a few validation and unused-code items are low severity.

**Verdict: APPROVED FOR COMMIT WITH WARNINGS**

This review does not commit, push, or deploy.
