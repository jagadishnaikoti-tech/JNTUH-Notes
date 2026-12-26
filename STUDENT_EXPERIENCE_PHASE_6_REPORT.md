# Student Experience 2.0 — Phase 6 PYQ Practice Arena

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**References:** `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`, `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`  
**Scope:** Protected PYQ Practice Arena, timed PDF practice sessions, session summary, practice history, and dashboard Practice Arena stats  
**Out of scope:** Structured question banks, answer keys, automatic marking, auth providers, Firebase project config, admin collections, rules deploy, commit, push, deploy

---

## Verdict

### **IMPLEMENTATION COMPLETE WITH ISSUES**

The Practice Arena, timed PDF workspace, session summary, history, and dashboard section are implemented on the existing owner `practiceSessions` collection. Catalog papers come from the real JNTUH Notes resource inventory. The arena does not mark PDF answers or invent scores. Production build, whitespace check, timer helper checks, catalog paper scan, and emulator rule tests passed. Signed-in practice start, timer UI, finish, history persistence, dashboard live stats, and Student A vs Student B isolation could not be exercised in the browser because this session had no student credentials, and the local Firestore rules are still undeployed. Until those rules are published, live signed-in reads and writes against production Firebase will be denied.

---

## 1. Implementation summary

Students sign in, open `/practice`, and see catalogued previous-year papers with subject and year. They choose a planned duration of 30, 45, 60, 90, 120, or 180 minutes, then start a session. The workspace at `/practice/session/:sessionId` shows the paper title and subject, a Drive preview of the existing catalog file, a timer, and a finish action. Answers are attempted independently on the PDF. The arena records the attempt only.

On finish, the student confirms the action and may optionally choose a self-assessment:

- Not attempted completely
- Partially completed
- Completed

The saved record stores the resource identifier, paper title, subject, start timestamp, finish timestamp, elapsed duration, planned duration, status, and optional self-assessment. No marks or percentages are calculated.

Practice history lists previous sessions newest first, with title, subject, date, duration, and completion status. The original PDF can be reopened when the file is still in the catalog. Empty, loading, and error states are shown.

The dashboard Practice Arena card reads real session documents. It shows the most recent session, the recorded session count, total finished practice time, and a link to the arena. Guests opening `/practice` or `/practice/session/:sessionId` are redirected to sign-in. Practice Arena links appear only in signed-in navigation.

---

## 2. Practice session data structure

Phase 2 already stored sessions at `users/{uid}/practiceSessions/{sessionId}`. Phase 6 kept that path. It did not create a second collection and it did not store Drive URLs, answers, credentials, or scores.

| Field | Type | Notes |
| --- | --- | --- |
| `mode` | `pdf` | Required |
| `fileId` | catalog resource id | Required; immutable after create |
| `title` | string, 1–300 | Catalog paper title snapshot |
| `yearId` | `1–4` or `null` | Optional year snapshot |
| `subject` | string, ≤80 | Optional subject snapshot |
| `startedAt` | timestamp | Required; immutable after create |
| `endedAt` | timestamp or `null` | Set on finish or abandon |
| `durationSec` | int 0–86400 or `null` | Computed from timestamps on finish |
| `plannedDurationSec` | int 60–86400 or `null` | Chosen practice duration |
| `selfScore` | `null` | Left empty; PDF papers are not scored |
| `selfScoreMax` | `null` | Left empty |
| `selfAssessment` | `incomplete` \| `partial` \| `completed` \| `null` | Optional student note |
| `status` | `in-progress` \| `completed` \| `abandoned` | Abandoned is never stored as completed |
| `createdAt`, `updatedAt` | timestamp | Server time |

The service resolves the Firebase Auth `currentUser.uid` itself. Callers never pass a student id.

---

## 3. Timer implementation and reliability

Elapsed time is derived from persisted timestamps, not from counting interval ticks. `elapsedPracticeSec` uses `startedAt` and, when present, `endedAt`. A 1-second interval only refreshes the displayed clock. After a refresh or a return visit, the workspace reloads the session by id and recomputes elapsed and remaining time from those stored values.

The workspace shows remaining planned time while a session is in progress, plus elapsed time in the supporting line. When the planned time runs out, the session stays `in-progress` and the student is told to finish or abandon it. Time-up does not silently complete the session.

Reliability rules in the service and UI:

- Starting the same paper while that paper is already in progress resumes the existing session.
- Starting a different paper while any session is in progress is rejected with `session-active`.
- The arena disables **Start Practice** while a session is in progress and offers **Resume practice**.
- Finish and abandon both ask for confirmation.
- The finish button is disabled while a save is in flight.
- Finishing a session that is already finished returns the existing record instead of writing a second finish.
- Duration on finish is computed in the service from timestamps and capped at 86400 seconds.
- Leaving the workspace without finishing or abandoning leaves the session `in-progress`. The app does not mark an abandoned visit as completed.
- Session records do not store credentials or sensitive account data.

Helper checks run in this session: **14/14 PASS**, including elapsed time from timestamps, remaining time, clock formatting, `60 minutes = 3600 seconds`, `endedAt` used after a simulated refresh, and totals that sum finished durations only.

---

## 4. Pages and components created or modified

### Created in Phase 6

- `src/lib/pyqCatalog.js` — previous-year paper filter over the existing catalog records
- `src/lib/practiceTimer.js` — elapsed/remaining helpers, duration options, history summary
- `src/pages/Practice.jsx` — protected arena, duration select, year tabs, paper list, start/resume, history
- `src/pages/PracticeSession.jsx` — protected workspace, timer, Drive preview, finish confirmation, optional self-assessment, session summary
- `STUDENT_EXPERIENCE_PHASE_6_REPORT.md`

### Modified in Phase 6

- `src/lib/studentPractice.js` — require a planned duration; resume the same in-progress paper; block a second active paper; compute finish duration from timestamps; store optional self-assessment; keep scores null
- `src/lib/studentData.js` — export practice, timer, and catalog helpers
- `src/lib/useStudentDashboard.js` — load `listPracticeSessions`
- `src/pages/Dashboard.jsx` — Practice Arena card with latest session, session count, total finished time, and arena link
- `src/App.jsx` — protected `/practice` and `/practice/session/:sessionId`
- `src/components/Sidebar.jsx`, `src/components/AuthNav.jsx`, `src/pages/Account.jsx` — signed-in Practice Arena links
- `src/lib/meta.js`, `src/lib/seo.js`, `scripts/gen-seo.mjs`, `public/robots.txt` — `/practice` noindex, prerender, sitemap exclude, `Disallow`
- `src/styles/student.css` — practice toolbar, paper list, clock, preview frame, stacked cards at 820px
- `firestore.rules` — optional `plannedDurationSec` and `selfAssessment`; `startedAt` immutable on update; completed or abandoned sessions cannot return to `in-progress`
- `scripts/test-student-data-rules.mjs` — practice isolation, invalid self-assessment, duration/self-assessment save, and reopen rejection

### Unchanged in Phase 6

- `src/components/PdfViewer.jsx` — reused as a modal preview; download authentication behaviour was not changed
- `src/lib/userAuth.js`, `src/context/AuthContext.jsx`, `src/lib/firebase.js`, `src/lib/adminAuth.js`
- Admin pages and admin permissions
- `src/data/resources.json` and Drive URLs
- `package.json`
- Authentication providers and Firebase project configuration
- Phase 1, Phase 2, Phase 3, Phase 4, and Phase 5 reports

Nothing was committed, pushed, or deployed. Firestore rules were not deployed.

A catalog scan of `src/data/resources.json` using the same classifier as the arena found **57** previous-year papers: year 1 = 10, year 2 = 24, year 3 = 13, year 4 = 10. Important-question titles outside the dedicated previous-papers folder were excluded. Every matched paper already had a catalog URL. No paper titles or resource URLs were invented.

---

## 5. Firestore integration and security

- Practice screens import `studentData.js`. They do not import Firestore.
- `listPracticeSessions`, `getPracticeSession`, `startPracticeSession`, and `finishPracticeSession` call `getStudentContext()`, which fails when no Firebase user is signed in.
- Rules keep `allow read, delete` and writes on `isOwner(uid)`. An admin claim still cannot read another student's practice sessions.
- `validPracticeSession` still requires `mode == 'pdf'`, a catalog `fileId`, a title, `startedAt`, and a known status. It now also accepts optional `plannedDurationSec` and `selfAssessment`. Unknown fields, including stored answers, remain rejected.
- Updates cannot change `fileId`, `mode`, `startedAt`, or `createdAt`. A completed or abandoned session cannot be written back to `in-progress`.
- Parent `users/{uid}` writes remain admin-only.
- `/practice` is a UX gate. Firestore owner rules remain the data boundary.
- Rules in this repository are local only. They were not deployed or weakened.

Emulator isolation for practice sessions:

- Student A can create, read, list, and save planned duration plus self-assessment on own sessions.
- Student B cannot read, list, or write Student A's practice sessions.
- An unauthenticated client cannot read, list, or write those documents.
- An admin token cannot read Student A's practice sessions.
- A session that stores answers is rejected.
- An invalid self-assessment is rejected.
- Student A cannot reopen a completed session.

---

## 6. Test results

`package.json` has no unit-test script. Automated coverage is the Firestore emulator rules suite, a local timer helper check, and a catalog paper scan.

| Check | Result |
| --- | --- |
| Timer helper checks in `src/lib/practiceTimer.js` | **PASS** — 14/14 |
| Catalog PYQ scan against `src/data/resources.json` | **PASS** — 57 papers, all with catalog URLs |
| `firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"` | **PASS** — **90/90** |
| Student B and unauthenticated practice isolation | **PASS** in emulator |
| Guest cannot write practice sessions | **PASS** in emulator for unauthenticated writes; guest `/practice` also redirects to sign-in |
| Practice session creation, timer UI, finish, and history in the live app | Implemented; **not** exercised in a live signed-in browser session |
| Dashboard practice stats with a real saved row | Implemented; **not** exercised in a live signed-in browser session |

Permission-denied log lines during the emulator run are expected for the negative cases. The suite still reported `90/90 passed`.

---

## 7. Build and diff-check results

| Check | Result |
| --- | --- |
| `npm run build` | **PASS** — Vite build + `gen-seo` (81 route documents, sitemap 66 URLs) |
| `git diff --check` | **PASS** — exit 0; Git printed LF/CRLF warnings only |
| Lints on practice pages, dashboard, timer/catalog helpers, practice service, `App.jsx`, sidebar, account nav | **PASS** |
| `dist/practice/index.html` | `noindex, follow` |
| `/practice`, `/exams`, `/notes`, and `/dashboard` in `dist/sitemap.xml` | Absent |
| `dist/robots.txt` | `Disallow: /practice` |

---

## 8. Regression results

Local Vite: `http://127.0.0.1:5173/`

| Check | Result |
| --- | --- |
| Home public browsing | **PASS** |
| PPS subject page lists files | **PASS** |
| Guest Download href on the PPS page | **PASS** — `/signin?next=%2Fsubject%2Fyear1%2F1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` |
| Guest Save PDF on the PPS page | **PASS** — same `next` path |
| UNIT-1 preview opens the Drive iframe | **PASS** — `https://drive.google.com/file/d/1SV0SW109hEIC_CdVc12rcSP7r-ZOB6kl/preview` |
| Preview download and Save PDF gates | **PASS** — both route to sign-in with the subject `next` |
| Search `?q=UNIT-1` returns 210 results with guest Save PDF and Download | **PASS** |
| `/questions/guaranteed` shows guest Save PDF and Download | **PASS** |
| Guest `/practice` redirects to `/signin?next=%2Fpractice` | **PASS** |
| Guest `/practice/session/sessStudentA01` redirects to `/signin?next=%2Fpractice%2Fsession%2FsessStudentA01` | **PASS** |
| Guest `/exams` redirects to `/signin?next=%2Fexams` | **PASS** |
| Guest `/notes` redirects to `/signin?next=%2Fnotes` | **PASS** |
| Guest `/dashboard` redirects to `/signin?next=%2Fdashboard` | **PASS** |
| Guest sidebar does not show Practice Arena, Exam timetable, or Personal notes | **PASS** |
| Public **PRACTICE** sidebar item remains the existing CodeChef link | **PASS** |
| `/admin/login` shows Administrator sign in | **PASS** |
| Light theme restored after the check | **PASS** |
| Dark theme on home, search, questions, and the PPS page | **PASS** — `data-theme="dark"`, no horizontal overflow at the measured widths |
| Desktop 1280 search | **PASS** — no horizontal overflow; 210 results |
| Tablet 768 search | **PASS** — no horizontal overflow |
| Mobile 390 search, questions, PPS page, and practice sign-in redirect | **PASS** — no horizontal overflow |
| Auth, Firebase config, admin, catalog, and `package.json` | **PASS** — those files were not modified by this phase |
| Live student sign-in | **BLOCKED** — no student credentials in this session |
| Signed-in practice start, timer, finish confirmation, and summary persistence | **BLOCKED** — no student session |
| Signed-in refresh, navigation, and abandoned-session handling | **BLOCKED** — no student session |
| Practice history retrieval and PDF reopen in the live UI | **BLOCKED** — no student session |
| Dashboard Practice Arena with live records | **BLOCKED** — no student session; rules also undeployed |
| Student A vs Student B in the live UI | **BLOCKED** — no two student sessions; emulator rules did prove owner isolation |
| Signed-in Practice Arena in dark/light and mobile layout | **BLOCKED** — `/practice` is behind sign-in |

---

## 9. Known limitations

1. **Rules are not deployed.** Live signed-in practice loads against production Firebase are expected to fail with permission errors until the local `firestore.rules` file is published in a later, explicitly requested deploy.
2. **Signed-in practice UI was not opened in the browser.** Start, timer, finish confirmation, summary persistence, refresh, history, and dashboard stats still need a credentialed pass after rules deploy.
3. Previous-year papers remain unstructured PDFs. There is no verified answer key, so the arena records an attempt and an optional self-assessment only. It does not calculate marks or percentages.
4. Paper selection uses catalog titles, folders, and paths. A paper whose title and folder do not match those patterns will not appear in the arena.
5. `startedAt` is written with a client timestamp so the workspace can compute elapsed time immediately. Duration is later recomputed from the stored start and finish timestamps. Firestore rules do not independently recompute `durationSec` from those timestamps.
6. Rules still allow a nullable numeric `selfScore` and `selfScoreMax` from the Phase 2 schema. The Phase 6 service always writes both as `null`, and the UI never asks for a score.
7. Closing the workspace without finishing leaves the session `in-progress`. The student can resume it later. The app does not auto-abandon that session.
8. Only one in-progress session is allowed. Another paper cannot be started until the current session is finished or explicitly abandoned.
9. Dashboard total practice time sums `durationSec` from completed and abandoned sessions only. An in-progress session is counted in the session total and shown as the latest or resumable session, but its live elapsed time is not added until it is finished.
10. If a saved paper is later removed from the catalog, history still shows the stored title, but the PDF cannot be reopened from the arena.
11. Drive preview depends on the existing Google Drive preview URL. The universal `PdfViewer` modal is unchanged.
12. Privacy policy copy was not updated in this phase.
13. The public **PRACTICE** sidebar item remains the existing CodeChef link. Practice Arena appears only in signed-in navigation.

---

## 10. Manual testing instructions

1. Start the app with `npm run dev` and open `http://127.0.0.1:5173/`.
2. Confirm Home still loads while signed out.
3. Open `/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY`. Confirm **Preview**, **Open**, guest **Download**, and guest **Save PDF**.
4. Preview `UNIT-1.pdf` and confirm the Drive preview opens, with the download sign-in gate still present, then close it.
5. Open `/search?q=UNIT-1` and `/questions/guaranteed` and confirm the same guest actions.
6. Open `/practice`, `/practice/session/any-id`, `/exams`, `/notes`, and `/dashboard` while signed out and confirm redirect to sign-in.
7. Open `/admin/login` and confirm the administrator form still renders.
8. Toggle dark mode and light mode. Resize to desktop, tablet, and mobile widths.
9. After rules are deployed, sign in as Student A.
10. Open `/practice`. Confirm the introduction, duration select, year filters, catalog paper titles and subjects, and the empty history state.
11. Choose a duration, start a paper, and confirm the workspace shows the paper title, subject, timer, PDF preview, and a note that answers are attempted independently.
12. Refresh the workspace and confirm the timer continues from the stored start time rather than resetting to zero.
13. Navigate away, return through **Resume practice**, and confirm the same session reloads.
14. Click **Finish Practice** and confirm that finishing requires confirmation. Optionally choose a self-assessment, then confirm the summary stores elapsed time and does not show marks.
15. Start another paper and confirm a second active session is blocked until the current one is finished or abandoned.
16. Abandon a session and confirm history records it as abandoned, not completed.
17. Open history and confirm newest-first order, paper title, subject, date, duration, status, and **Reopen PDF**.
18. Open `/dashboard` and confirm Practice Arena shows the latest session, the real session count, total finished practice time, and a link to the arena.
19. Sign in as Student B and confirm Student A's practice sessions are not visible.
20. Confirm a guest still cannot open the arena or write practice records.
21. Open `/practice`, a practice workspace, and `/dashboard` in dark and light themes on desktop and mobile.
22. Confirm bookmarks, personal notes, exam timetable, preview, and the download sign-in gate still work.

---

IMPLEMENTATION COMPLETE WITH ISSUES
