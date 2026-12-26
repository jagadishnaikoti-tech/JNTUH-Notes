# Student Experience 2.0 — Phase 7 Final Integration, Security Review and QA

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**References:** `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`, `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`  
**Scope:** Integration review, Firestore security audit, public/guest QA, regression, and clearly scoped fixes  
**Out of scope:** New major features, auth architecture changes, Firebase project config, rules deploy, commit, push, deploy

---

## Verdict

### **FINAL QA PASS WITH ISSUES**

Student Experience 2.0 is wired together in source: protected routes, owner services, dashboard links, bookmarks, notes, exams, and the PYQ Practice Arena all sit on the same catalog identifiers and the same owner Firestore paths. Local Firestore emulator tests passed **90/90**. Production build and `git diff --check` passed. Guest browsing, download/save sign-in gates, admin login isolation, light/dark theme, and desktop/tablet/mobile public pages held up in the local browser.

Signed-in student journeys could **not** be exercised in the browser. This session had no student credentials, no accounts were created, and the local Firestore rules remain undeployed. Live production reads and writes of student records will be denied until those rules are published after a separate approval. Authenticated UI, Student A vs Student B browser isolation, and live dashboard persistence therefore remain blocked.

---

## 1. Executive summary

This phase re-read the six earlier reports, then verified the current source, routes, services, and `firestore.rules` rather than trusting those reports.

What passed:

- Guest visits to `/dashboard`, `/notes`, `/exams`, `/practice`, `/practice/session/:sessionId`, and `/account` redirect to sign-in with `?next=`.
- Public browsing, search, questions, PDF preview, download gate, save-PDF gate, sign-in, sign-up, Google sign-in UI, and admin login/guest deny still work.
- Owner Firestore rules isolate bookmarks, notes, exams, progress, practice sessions, activity, and academic preferences. Unauthenticated users and admin claims cannot read another student's private records.
- Emulator rules suite: **90/90 PASS**.
- `npm run build`: **PASS**.
- `git diff --check`: **PASS**.
- Local helper checks for practice timer and Asia/Kolkata exam time: **17/17 PASS**.
- Live catalog scan: **57** previous-year papers with catalog `fileId` and title.

What remains:

- No signed-in browser proof of dashboard data, bookmark CRUD, notes CRUD, exam CRUD, or practice start/resume/finish.
- Local rules are undeployed.
- A few low/medium residual risks are documented below and were not treated as live browser failures.

Phase 7 applied only clearly scoped integration fixes. It did not change authentication, Firebase config, dependencies, or security rules.

---

## 2. Six-phase implementation review

| Phase | Intended result | Current source status |
| --- | --- | --- |
| 1 Architecture audit | Identify catalog, auth, preview, and security constraints | Confirmed. PYQs remain Drive PDFs. No question bank or auto-scoring exists. |
| 2 Secure student data | Owner collections under `users/{uid}`, services resolve `currentUser.uid` | Confirmed in `studentDb.js` and `firestore.rules`. |
| 3 My Learning Dashboard | Protected `/dashboard` with year/semester, activity, saved PDFs, exams | Confirmed. Guest redirect works. Signed-in data load not browser-tested. |
| 4 Bookmarks and notes | Save PDF from subject/search/questions/preview; private notes | Confirmed in UI wiring. Signed-in CRUD not browser-tested. |
| 5 Exam countdown and timetable | Protected `/exams`, Kolkata dates, dashboard upcoming exams | Confirmed in helpers and routes. Signed-in CRUD not browser-tested. |
| 6 PYQ Practice Arena | Protected `/practice` and session workspace, timestamp timer, history | Confirmed. Catalog currently yields 57 papers. Signed-in practice not browser-tested. |

Live route table in `src/App.jsx`:

- Public: `/`, `/years`, `/year/:yearId`, `/subject/:groupId/:folderId`, `/search`, `/questions/:category`, `/signin`, `/signup`
- Protected student: `/account`, `/dashboard`, `/notes`, `/exams`, `/practice`, `/practice/session/:sessionId`
- Admin: `/admin/*`, separate from the public layout

`public/robots.txt` disallows `/admin`, `/dashboard`, `/notes`, `/exams`, and `/practice`. Student routes are also `noindex` in `src/lib/seo.js`.

---

## 3. Complete student journey results

Verification types used in this table:

- **Browser guest:** actually opened in the local browser at `http://127.0.0.1:5173`
- **Source:** read from current components/services/rules
- **Emulator:** Firestore emulator identities `student-a`, `student-b`, unauthenticated, and `admin-1`
- **Blocked:** signed-in browser workflow; no credentials

### A. Authentication and Dashboard

| Check | Result | Evidence |
| --- | --- | --- |
| Guest opens `/dashboard` | PASS | Browser guest redirected to `/signin?next=%2Fdashboard` |
| Guest is redirected to sign-in | PASS | Same redirect, with Continue with Google and email/password form |
| Authenticated student accesses dashboard | BLOCKED | No student credentials |
| Academic year and semester display | SOURCE ONLY | Dashboard chips write `yearId` 1–4 and semester 1–2 through `saveAcademicPreferences` |
| Dashboard data belongs to the authenticated student | SOURCE + EMULATOR | Services resolve `currentUser.uid`; emulator denies cross-user reads |
| Empty states when there is no student data | SOURCE ONLY | Dashboard empty copy exists for continue, exams, activity, progress, saved PDFs, practice |

Guest sidebar showed public PRACTICE and did not show My learning, Personal notes, Exam timetable, or Practice Arena.

### B. Bookmarks and Saved PDFs

| Check | Result | Evidence |
| --- | --- | --- |
| Bookmark from subject page | SOURCE + GUEST GATE | `DocumentCard` / `FileTree` render `BookmarkButton`. Guest Save PDF on PPS went to `/signin?next=%2Fsubject%2Fyear1%2F1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` |
| Bookmark from Search | SOURCE + GUEST GATE | Search result rows include `BookmarkButton`. Guest save went to `/signin?next=%2Fsearch%3Fq%3DUNIT-1` |
| Bookmark from Questions | SOURCE + GUEST GATE | `/questions/guaranteed` and `/questions/short` guest save went to sign-in with the current path |
| Bookmark from Preview | SOURCE + GUEST GATE | Preview toolbar showed Sign in to save |
| Saved PDF appears on dashboard | BLOCKED | Signed-in dashboard not opened |
| Remove bookmark | BLOCKED | Signed-in remove not exercised |
| Dashboard updates after remove | SOURCE ONLY | `onRemoveBookmark` filters local state; preview close now reloads bookmarks |
| Duplicate bookmarks prevented | SOURCE + EMULATOR | Document id is `fileId`. Second `saveBookmark` returns the existing record. Rules require `bookmarkId == fileId` |

### C. Personal Notes

| Check | Result | Evidence |
| --- | --- | --- |
| Create a note | BLOCKED | `/notes` guest redirect passed; signed-in create not exercised |
| Edit a note | BLOCKED | Source has edit form and `updateNote` |
| Delete with confirmation | SOURCE ONLY | Notes UI uses Delete, then Confirm delete / Cancel |
| Associate a note with a PDF | SOURCE ONLY | Catalog search + selected file snapshot |
| Manual PDF page number | SOURCE + EMULATOR | Service accepts integers 1–5000. Emulator rejected page number `0` |
| Notes remain private | EMULATOR | Student B, unauthenticated, and admin cannot read Student A notes |

### D. Exam Timetable

| Check | Result | Evidence |
| --- | --- | --- |
| Create / edit / delete exam | BLOCKED | `/exams` guest redirect passed; signed-in CRUD not exercised |
| Upcoming exams on dashboard | SOURCE ONLY | Dashboard filters `isUpcomingExam` and links to `/exams` |
| Upcoming and past classification | SOURCE + HELPERS | `isUpcomingExam` / `isPastExam` use Asia/Kolkata calendar date. Helper checks passed |
| Countdown uses Asia/Kolkata | SOURCE + HELPERS | `examCountdownLabel` and `formatExamInKolkata`. IST 10:00 converts to 04:30 UTC |
| Date sorting | SOURCE + HELPERS | `sortExamsChronologically` orders by `examDate` then `examTime` |

HTML `type="time"` in the current browser submitted `10:00`, matching the service and rules `HH:mm` format.

### E. Practice Arena

| Check | Result | Evidence |
| --- | --- | --- |
| Guest opens `/practice` | PASS | Redirected to `/signin?next=%2Fpractice` |
| Guest opens a session URL | PASS | `/practice/session/sessStudentA01` redirected to sign-in with that path |
| Real catalog PYQ papers display | SOURCE ONLY | `listPyqPapers()` returned 57 catalog papers in the live Vite app |
| Start / resume / finish session | BLOCKED | Signed-in arena not opened |
| Timer uses persisted timestamps | SOURCE + HELPERS | `elapsedPracticeSec` uses `startedAt` / `endedAt`. Interval only refreshes the display |
| Summary and optional self-assessment | SOURCE + EMULATOR | Finish writes status, duration, and optional `incomplete` / `partial` / `completed`. Invalid assessment rejected by rules |
| Practice history updates | BLOCKED | Signed-in history not exercised |
| Dashboard statistics reflect finished sessions | SOURCE ONLY | `summarizePracticeSessions` totals finished durations only. Helper check passed |

### F. Cross-feature checks that could be proven without a student login

- Guest preview on the PPS subject page loaded the Drive iframe and kept download/save behind sign-in.
- Guest preview on Guaranteed Questions did the same.
- Mobile preview at 390px kept the close control visible and had no horizontal overflow.
- Catalog missing-file fallbacks exist: dashboard saved PDFs can still be removed; notes say the linked PDF is gone; practice history can fall back to Open subject.

---

## 4. Cross-feature integration results

| Integration | Result | Notes |
| --- | --- | --- |
| Bookmarked papers can be reopened | SOURCE ONLY | Dashboard Saved PDFs preview the catalog file when `getCatalogFile` still finds it |
| Notes linked to PDFs navigate correctly | SOURCE ONLY | Notes list links to `/subject/{groupId}/{folderId}` from the catalog snapshot |
| Practice sessions reopen original papers | SOURCE ONLY | History **Reopen PDF** opens the catalog file. Workspace embeds the Drive preview for `session.fileId` |
| Dashboard sections link to feature pages | SOURCE ONLY | Upcoming exams → `/exams`. Practice → `/practice`. Notes → `/notes`. Year chip → `/year/:id` |
| Resource IDs and titles remain consistent | SOURCE ONLY | Bookmarks, activity, progress, and practice store catalog `fileId`. Titles are snapshots, with catalog title preferred on display |
| Deleted or unavailable resources do not crash | SOURCE ONLY | Missing catalog files show a missing-state line and hide Preview/Reopen when no file remains |
| Updates appear across dashboard and feature pages | PARTIAL SOURCE | BookmarksProvider keeps the saved-id set. Dashboard preview close now reloads saved PDFs. Signed-in consistency not browser-tested |

Phase 7 source fixes that restore integration:

1. Search file-title opens now carry `data-doc-action="open"`, so a signed-in title click can be recorded as activity.
2. Dashboard saved-PDF preview close now reloads bookmarks, so removing a save from the preview modal does not leave a stale dashboard row.
3. Practice paper preview/reopen, practice workspace open/preview, and dashboard saved-PDF preview now emit the same `data-doc-id` / `data-doc-action` markers used by `StudentActivityTracker`.

These signed-in activity writes were not browser-tested.

---

## 5. Firestore security audit

Reviewed file: `firestore.rules`.

Ownership model:

- `isOwner(uid)` requires a signed-in user whose `request.auth.uid` matches the path.
- Student records live only in `users/{uid}/{bookmarks,notes,exams,progress,practiceSessions,activity,preferences}`.
- Admin claim does **not** grant read or write on those subcollections.
- There is no `match /{document=**}` wildcard.
- Unmatched paths remain denied.

| Requirement | Result |
| --- | --- |
| Students access only their own records | PASS in emulator |
| Unauthenticated users cannot read or write private student data | PASS in emulator |
| Student A cannot access Student B bookmarks | PASS |
| Student A cannot access Student B notes | PASS |
| Student A cannot access Student B exams | PASS |
| Student A cannot access Student B progress | PASS |
| Student A cannot access Student B practice sessions | PASS |
| Student A cannot access Student B activity | PASS |
| Admin claims do not grant another student's private records | PASS for all seven personal collections |
| Students cannot modify admin-managed collections | PASS: channels, `settings/public`, `analyticsDaily`, and profile documents |
| No broad wildcard grant | PASS |
| Field validation and ownership checks | Consistent with the service layer for required keys, lengths, resource ids, Kolkata exam fields, and practice status transitions |

Additional rule observations, not treated as live exploits:

- Practice create requires a valid session shape, but it does not require `status == "in-progress"` or a planned duration. The client service writes those values. Tightening create rules would be a security-policy change and was not done in this phase.
- Rules still allow nullable numeric `selfScore` / `selfScoreMax`. The UI writes `null` and does not score PDFs.
- Parent `users/{uid}` remains readable by the owner and writable only by admin. Personal study data stays in the subcollections.

Rules were **not** weakened. Rules were **not** deployed.

Service-layer notes:

- Every student service calls `getStudentContext()`, which reads Firebase Auth `currentUser`. Callers never pass a uid.
- Duplicate Firestore access is centralized in `studentDb.js`. UI pages import from `studentData.js`.
- `saveProgress`, `getActivePracticeSession`, and `removePracticeSession` are exported and unused by current screens. Progress remains display-only, matching earlier phases.

---

## 6. Emulator test results

Command:

```
firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"
```

Result: **90/90 PASS**

Identities used:

- Unauthenticated emulator client
- `student-a` with `admin: false`
- `student-b` with `admin: false`
- `admin-1` with `admin: true`

Covered:

- Create/read own records for bookmarks, notes, exams, progress, practice sessions, activity, preferences
- Cross-user read/write denial
- Unauthenticated read/write denial
- Admin read denial on private student subcollections
- List isolation for notes, exams, practice sessions, and bookmarks
- Note update ownership
- Bookmark delete ownership and recreate after delete
- Validation rejects: extra bookmark URL field, note page `0`, oversized note body, non-Kolkata timezone, empty exam subject, empty exam time, oversized venue, invalid preference year, stored practice answers, invalid self-assessment
- Completed practice sessions cannot be reopened
- Existing admin/public channel and settings behavior still works

These tests used emulator identities only. They are not a substitute for signed-in browser isolation with two real student accounts.

After the run, the leftover Firestore emulator process on port 8080 was stopped. Port 8080 was not listening at the end of this phase.

`package.json` has no unit-test script. The relevant automated Student Experience suite is `scripts/test-student-data-rules.mjs`. Local helper checks for timer and Kolkata time passed **17/17**.

---

## 7. UI and responsive QA

Local Vite app: `http://127.0.0.1:5173`

| Surface | Desktop 1280 | Tablet 768 | Mobile 390 | Notes |
| --- | --- | --- | --- | --- |
| Homepage | PASS, no overflow | PASS, no overflow, menu available | PASS, no overflow | Light and dark both loaded |
| Subject page PPS | PASS | Not separately rechecked after tablet home | PASS, 6 files, no overflow | Guest download/save gated |
| Search `UNIT-1` | PASS, 210 file opens marked `data-doc-action="open"` | — | PASS, no overflow | Guest save/download gated |
| Guaranteed Questions | PASS after auth hydration | — | — | Preview iframe and guest gates passed |
| Short Questions | — | — | PASS, guest gates | One catalog paper |
| Sign-in / sign-up | PASS | — | Sign-in overflow false at 390 | Google button present |
| PDF preview modal | PASS | — | PASS | Close control present; iframe used Drive `/preview` |
| Dashboard / notes / exams / practice forms | Guest redirect only | Guest redirect only | Guest redirect only | Signed-in forms **BLOCKED** |
| Practice workspace | Guest redirect only | — | Guest redirect only | Signed-in timer/workspace **BLOCKED** |

Theme:

- Dark mode switched on the homepage. `data-theme="dark"`, body background `rgb(18, 21, 66)`, no overflow at 1280.
- Theme was restored to light at the end of QA.

Signed-in navigation, dashboard cards, notes forms, exam forms, and the practice workspace could not be visually confirmed with a student session.

Public pages checked for horizontal overflow did not overflow at the widths above. No clipped guest controls or overlapping public actions were observed on the inspected routes.

---

## 8. Regression testing

| Existing feature | Result | Evidence |
| --- | --- | --- |
| Homepage | PASS | Guest home loaded, year cards present, public sidebar intact |
| Public browsing | PASS | `/years` loaded 1st–4th year cards |
| Subject pages | PASS | PPS page listed 6 files |
| Search | PASS | `/search?q=UNIT-1` returned results |
| Questions | PASS | `/questions/guaranteed` and `/questions/short`. Bare `/questions` is not a route and correctly 404s |
| PDF preview | PASS | Subject and questions preview opened Drive iframes |
| PDF download sign-in gate | PASS | Guest Download became Sign in to download with `?next=` |
| Sign-in and sign-up | PASS | Forms rendered; no account was submitted |
| Google authentication UI | PASS | Continue with Google present on sign-in and sign-up. Google popup was not completed |
| Admin login | PASS | `/admin/login` showed Administrator sign in |
| Admin dashboard guest deny | PASS | `/admin/dashboard` redirected to `/admin/login` |
| Existing SEO and routes | PASS | Home, subject, search, questions, student `noindex` routes, robots disallows |

Admin dashboard content and admin permissions after a real admin login were not re-tested. No admin credentials were used.

---

## 9. Build and diff-check results

| Command | Result |
| --- | --- |
| `npm run build` | **PASS**. Vite built 1697 modules. `gen-seo` wrote 81 route documents and a 66-URL sitemap. |
| `git diff --check` | **PASS**. Exit code 0. Git printed LF/CRLF warnings only. |
| Firestore emulator rules tests | **PASS**. 90/90 |
| Practice/Kolkata helper checks | **PASS**. 17/17 |
| Live PYQ catalog scan in the Vite app | **PASS**. 57 papers, none missing `fileId` or title |

No dependencies were installed.

---

## 10. Issues discovered and fixes applied

### Fixed in Phase 7

| ID | Severity | Issue | Fix |
| --- | --- | --- | --- |
| P7-1 | Medium | Search file-title opens lacked `data-doc-action="open"`, so signed-in title clicks would not feed dashboard activity | Added the attribute on the search file primary link |
| P7-2 | Medium | Unbookmarking from a dashboard PDF preview could leave a stale Saved PDFs row, because preview state was separate from the dashboard list | After preview close, dashboard reloads bookmarks. `closePreview` is stable for the viewer effect |
| P7-3 | Low | Practice preview/reopen, practice workspace open, and dashboard saved-PDF preview did not emit activity markers | Added `data-doc-id` hosts and `data-doc-action` on those controls |

These fixes stay inside existing Student Experience 2.0 wiring. They do not change auth, rules, or data models.

### Remaining issues, not fixed

| ID | Severity | Issue | Why it was not changed |
| --- | --- | --- | --- |
| P7-4 | High | Signed-in browser journeys are unverified | No student credentials. Creating accounts was not authorized |
| P7-5 | High | Local Firestore rules are undeployed | Phase restriction. Live signed-in production writes will permission-deny |
| P7-6 | Medium | `startPracticeSession` lists then writes without a transaction | Concurrent starts in two tabs could theoretically create two in-progress sessions. Not reproduced in the browser. A transactional start would be a later approval item |
| P7-7 | Low | Practice create rules do not require `in-progress` or `plannedDurationSec` | Tightening rules is a security-policy change and needs approval |
| P7-8 | Low | Dashboard and Notes `formatWhen` only call `value?.toDate?.()` | Live Firestore timestamps expose `toDate`. Not reproduced as a UI failure |
| P7-9 | Low | `normalizeExamTime("10:00:00")` is rejected by `isExamTime` | Current HTML time input submitted `10:00`. Not reproduced |
| P7-10 | Low | Progress rows store no title; missing catalog files fall back to "Study document" | Does not crash. Progress UI is display-only |
| P7-11 | Informational | `saveProgress`, `getActivePracticeSession`, and `removePracticeSession` are unused by screens | Left in place to avoid unrelated cleanup |
| P7-12 | Informational | Dashboard notes card is a link only | Matches Phase 4 |
| P7-13 | Informational | Public sidebar PRACTICE remains the existing CodeChef link | Practice Arena is signed-in navigation only |
| P7-14 | Informational | Bookmark save is read-then-write | Document id is `fileId`. A second create becomes an update and is denied if `createdAt` changes. `BookmarkButton` busy state reduces double clicks |

No Critical issues were found in source, emulator tests, or guest browser QA.

---

## 11. Remaining risks and blocked tests

Blocked:

- All signed-in dashboard, bookmark, notes, exam, and practice browser workflows
- Student A vs Student B isolation in the real app UI
- Live production student reads/writes, because rules are undeployed
- Admin dashboard after a real admin login
- Completing Google sign-in

Risks:

- Until rules are deployed, a signed-in student using the current production Firebase project will not be able to load or save Student Experience records.
- Concurrent practice starts are not transactionally unique.
- Dashboard/notes date formatting assumes Firestore Timestamp `.toDate()`.
- Practice Arena papers are catalog PDFs. There is still no answer key or automatic marking.

---

## 12. Authenticated manual testing checklist

Do this only with authorized student accounts. Do not use production student data from unrelated people. Prefer a non-production Firebase project if one is available. Rules must be deployed to the target project before live writes can succeed.

### Student A journey

1. Sign in as Student A.
2. Open `/dashboard`. Confirm year/semester empty state, then save a year and semester and refresh.
3. From a subject page, Search, Questions, and Preview, save the same PDF. Confirm only one Saved PDFs row appears.
4. Remove that save from the dashboard and from the preview modal. Confirm both the dashboard list and Save/Saved buttons update.
5. Create a note, edit it, attach a PDF, enter a page number, then delete it only after Confirm delete.
6. Create an exam for today and one for a past date. Confirm Upcoming/Past tabs, Kolkata labels, countdown, and dashboard upcoming exam.
7. Edit and delete an exam.
8. Open `/practice`. Confirm real catalog papers, start a session, refresh, and confirm the timer continues from stored timestamps.
9. Resume the session, finish it, optionally save a self-assessment, and confirm history plus dashboard practice stats.
10. Confirm dashboard Continue studying / Recently viewed after preview, open, and download.
11. Confirm a missing catalog file, if one can be simulated locally, does not crash the dashboard.

### Student A vs Student B isolation

1. As Student A, create at least one bookmark, note, exam, and practice session. Note the document ids if visible in the UI or emulator.
2. Sign out. Sign in as Student B.
3. Confirm Student B dashboard, notes, exams, and practice history do not show Student A's records.
4. As Student B, try opening Student A's practice session URL `/practice/session/{studentASessionId}`. The workspace must not show Student A's paper or timer as Student B's session.
5. Optional emulator/console check: Student B must receive permission-denied when reading `users/{studentAUid}/bookmarks`, `notes`, `exams`, `progress`, `practiceSessions`, `activity`, and `preferences/academic`.
6. Repeat with an admin account: admin tools may still work, and admin must still be denied Student A private subcollections.

### Guest and regression after signed-in testing

1. Sign out. Confirm student routes redirect to sign-in.
2. Recheck homepage, subject page, search, questions, preview, download gate, sign-in, sign-up, and admin login.

---

## 13. Exact files modified during Phase 7

Source fixes:

- `src/pages/SearchPage.jsx` — search file-title open activity marker
- `src/pages/Dashboard.jsx` — preview-close bookmark refresh; saved-PDF activity markers
- `src/pages/Practice.jsx` — practice paper/history activity markers
- `src/pages/PracticeSession.jsx` — workspace preview/open activity markers

Report:

- `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`

No rules, Firebase config, package, auth, or admin files were modified in Phase 7.

---

## 14. Git status and deployment status

- Branch: `main`
- Working tree: dirty with the existing uncommitted Student Experience campaign, earlier untracked QA reports/screenshots, and this Phase 7 report
- Phase 7 did not commit, push, deploy, or deploy Firestore rules
- Phase 7 did not run `git add -A`, reset, or discard unrelated work
- Firestore rules remain local and undeployed
- Firebase project configuration was not modified

`git status --short` at the end of Phase 7 still showed the earlier campaign files, including modified `firestore.rules`, student-related source, and untracked Student Experience pages/services/reports. The Phase 7 report is an additional untracked file.

---

## Final verdict

### **FINAL QA PASS WITH ISSUES**
