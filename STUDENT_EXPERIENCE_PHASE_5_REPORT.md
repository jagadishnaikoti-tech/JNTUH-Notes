# Student Experience 2.0 — Phase 5 Exam Countdown and Timetable

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**References:** `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`, `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`  
**Scope:** Student-managed exam records, Asia/Kolkata countdown, protected `/exams` timetable, and dashboard Upcoming Exams  
**Out of scope:** Official JNTUH exam feeds, PYQ practice, auth providers, Firebase project config, admin collections, rules deploy, commit, push, deploy

---

## Verdict

### **IMPLEMENTATION COMPLETE WITH ISSUES**

Exam create/edit/delete UI, the protected timetable, Kolkata countdown helpers, and dashboard Upcoming Exams are implemented on the existing owner exam collection. Production build, whitespace check, countdown helper checks, and emulator rule tests passed. Signed-in exam CRUD, live countdown cards, and dashboard exam rows could not be exercised in the browser because this session had no student credentials, and the local Firestore rules are still undeployed. Until those rules are published, live signed-in reads and writes against production Firebase will be denied.

---

## 1. Implementation summary

Students can add, edit, and delete their own examinations from `/exams`. The form requires a title, subject, date, and start time. Subject code, venue, and additional instructions are optional. Choosing a catalog subject also stores the matching `yearId` and `folderId`. A past Kolkata date shows a notice and can still be saved. Delete asks for confirmation.

The timetable splits records into **Upcoming** and **Past**. Upcoming exams stay on the Kolkata calendar date of the exam, including after the start time, and move to Past on the next Kolkata day. Upcoming rows are sorted by date and time ascending. Past rows are sorted newest first. Each card shows subject, optional code, Kolkata date and time, optional venue, notes, a countdown label, and edit/delete actions.

The dashboard Upcoming Exams card now reads real exam documents. It shows the next upcoming exam, subject, optional code, Kolkata date and time, countdown, a count of any further upcoming exams, and a link to `/exams`. When no upcoming exam exists, the card shows an empty state and an **Add exam** action.

Guests opening `/exams` are redirected to `/signin?next=%2Fexams`. Exam timetable links appear only in signed-in navigation. This timetable is the student's own schedule, not an official JNTUH examination notice.

---

## 2. Exam data structure

Phase 2 already stored exams at `users/{uid}/exams/{examId}`. Phase 5 kept that path and the UTC `startsAt` instant. It did not invent a second collection.

Phase 2 allowed an empty subject and an empty `examTime`. Feature A and Feature E now require both. Phase 2 had no venue or subject-code fields. Those optional fields were added because this phase asked for them. The change tightens validation. It does not relax owner checks.

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string, 1–160 | Required |
| `subject` | string, 1–80 | Required in the service and rules |
| `subjectCode` | string, ≤40 | Optional |
| `yearId` | `1–4` or `null` | Set when the subject matches the catalog |
| `folderId` | resource id or empty | Set when the subject matches the catalog |
| `examDate` | `YYYY-MM-DD` | Asia/Kolkata calendar date |
| `examTime` | `HH:mm` | Required start time |
| `timeZone` | `Asia/Kolkata` | Required exact value |
| `startsAt` | timestamp | UTC instant derived from the Kolkata date and time |
| `venue` | string, ≤120 | Optional |
| `notes` | string, ≤500 | Optional additional instructions |
| `createdAt`, `updatedAt` | timestamp | Server time |

Services resolve the Firebase Auth `currentUser.uid` themselves. Callers never pass a student id. Drive URLs are not stored.

---

## 3. Countdown and timezone logic

India Standard Time is UTC+05:30 with no daylight-saving change. Helpers in `src/lib/studentTime.js` convert a Kolkata calendar date and time to a UTC instant without using the browser's local zone, and without parsing `YYYY-MM-DD` through `new Date("YYYY-MM-DD")`.

Example: `2026-12-24` at `10:00` IST is stored as `2026-12-24T04:30:00.000Z`.

Countdown uses the stored `startsAt` when present, then falls back to the Kolkata date and time:

| Condition | Label |
| --- | --- |
| Exam Kolkata date is before today in Kolkata | `Exam completed` |
| Same Kolkata date, and now is at or after `startsAt` | `Exam started` |
| Same Kolkata date, start time still ahead | `Today` |
| Exam date is the next Kolkata day | `Tomorrow` |
| Exam date is more than one Kolkata day ahead | `N days remaining` |

Completed exams never receive a negative remaining-day label. Classification uses the Kolkata calendar date: an exam remains **Upcoming** until that Kolkata day ends, even after it has started. The timetable refreshes `now` every 30 seconds so a label can change from `Today` to `Exam started` without a reload.

`daysUntilExam` compares Kolkata midnights, so the day count does not shift when the browser itself is outside India.

Helper checks run in this session:

- `2026-12-24 10:00` IST → `2026-12-24T04:30:00.000Z`
- On 19 Dec 2026 IST, that exam shows `5 days remaining`
- `Tomorrow`, `Today`, `Exam started`, and `Exam completed`
- A started exam on its Kolkata date stays upcoming
- Completed labels contain no negative number
- Kolkata midnight at `2026-12-23T18:30:00.000Z` is `2026-12-24`
- Chronological sort by date, then time

---

## 4. Pages and components created or modified

### Created in Phase 5

- `src/pages/Exams.jsx` — protected timetable, create/edit form, Upcoming/Past tabs, confirm delete
- `STUDENT_EXPERIENCE_PHASE_5_REPORT.md`

### Modified in Phase 5

- `src/lib/studentTime.js` — `examStartInstant`, `isPastExam`, `isUpcomingExam`, `examCountdownLabel`, `sortExamsChronologically`
- `src/lib/studentExams.js` — require subject and start time; store optional `subjectCode` and `venue`
- `src/lib/studentData.js` — export the new time helpers
- `src/pages/Dashboard.jsx` — next upcoming exam, countdown, timetable link, Add exam empty state
- `src/App.jsx` — protected `/exams`
- `src/components/Sidebar.jsx`, `src/components/AuthNav.jsx`, `src/pages/Account.jsx` — signed-in exam links
- `src/lib/meta.js`, `src/lib/seo.js`, `scripts/gen-seo.mjs`, `public/robots.txt` — `/exams` noindex, prerender, sitemap exclude, `Disallow`
- `src/styles/student.css` — exam form, tabs, countdown badge, stacked cards at 820px
- `firestore.rules` — exam schema tightened for required subject/time and optional venue/subject code
- `scripts/test-student-data-rules.mjs` — exam isolation and validation cases

### Unchanged in Phase 5

- `src/lib/userAuth.js`, `src/context/AuthContext.jsx`, `src/lib/firebase.js`, `src/lib/adminAuth.js`
- Admin pages and admin permissions
- `src/data/resources.json` and Drive URLs
- `package.json`
- Authentication providers and Firebase project configuration
- Phase 1, Phase 2, Phase 3, and Phase 4 reports

Nothing was committed, pushed, or deployed. Firestore rules were not deployed.

---

## 5. Firestore integration and security

- Exam screens import `studentData.js`. They do not import Firestore.
- `listExams`, `createExam`, `updateExam`, and `removeExam` call `getStudentContext()`, which fails when no Firebase user is signed in.
- Rules keep `allow read, delete` and writes on `isOwner(uid)`. An admin claim still cannot read another student's exams.
- `validExam` now requires a non-empty subject and an `HH:mm` start time, allows optional `subjectCode` and `venue`, and still requires `timeZone == 'Asia/Kolkata'` plus a timestamp `startsAt`.
- Parent `users/{uid}` writes remain admin-only.
- `/exams` is a UX gate. Firestore owner rules remain the data boundary.
- Rules in this repository are local only. They were not deployed or weakened.

Emulator isolation for exams:

- Student A can create, read, list, and save venue plus subject code on own exams.
- Student B cannot read, list, or write Student A's exams.
- An unauthenticated client cannot read, list, or write those documents.
- An admin token cannot read Student A's exams.
- Empty subject, empty start time, a non-Kolkata timezone, and a venue over 120 characters are rejected.

---

## 6. Test results

`package.json` has no unit-test script. Automated coverage is the Firestore emulator rules suite plus a local countdown helper check.

| Check | Result |
| --- | --- |
| Countdown helper checks in `src/lib/studentTime.js` | **PASS** — 14/14, including IST conversion, Today/Tomorrow/N days, Exam started, Exam completed, past/upcoming split, and sort |
| `firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"` | **PASS** — **85/85** |
| Student B and unauthenticated exam isolation | **PASS** in emulator |
| Guest cannot write exams | **PASS** in emulator for unauthenticated writes; guest `/exams` also redirects to sign-in |
| Create, edit, delete exam records in the live UI | Implemented; **not** exercised in a live signed-in browser session |
| Dashboard upcoming exam with a real saved row | Implemented; **not** exercised in a live signed-in browser session |

Permission-denied log lines during the emulator run are expected for the negative cases. The suite still reported `85/85 passed`.

---

## 7. Build and diff-check results

| Check | Result |
| --- | --- |
| `npm run build` | **PASS** — Vite build + `gen-seo` (80 route documents, sitemap 66 URLs) |
| `git diff --check` | **PASS** — exit 0; Git printed LF/CRLF warnings only |
| Lints on exams, dashboard, time helpers, exam service, `App.jsx`, sidebar, account nav | **PASS** |
| `dist/exams/index.html` | `noindex, follow` |
| `/exams`, `/notes`, and `/dashboard` in `dist/sitemap.xml` | Absent |
| `dist/robots.txt` | `Disallow: /exams` |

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
| Guest `/exams` redirects to `/signin?next=%2Fexams` | **PASS** |
| Guest `/notes` redirects to `/signin?next=%2Fnotes` | **PASS** |
| Guest `/dashboard` redirects to `/signin?next=%2Fdashboard` | **PASS** |
| Guest sidebar does not show Exam timetable or Personal notes | **PASS** |
| `/admin/login` shows Administrator sign in | **PASS** |
| Light theme restored after the check | **PASS** |
| Dark theme on home, search, questions, and the PPS page | **PASS** — `data-theme="dark"`, no horizontal overflow at the measured widths |
| Desktop 1280 search | **PASS** — no horizontal overflow; 210 results |
| Tablet 768 search | **PASS** — no horizontal overflow |
| Mobile 390 search, questions, PPS page, and exams sign-in redirect | **PASS** — no horizontal overflow |
| Auth, Firebase config, admin, catalog, and `package.json` | **PASS** — those files were not modified by this phase |
| Live student sign-in | **BLOCKED** — no student credentials in this session |
| Signed-in exam create, edit, delete | **BLOCKED** — no student session |
| Signed-in countdown cards and Upcoming/Past tabs | **BLOCKED** — no student session |
| Dashboard Upcoming Exams with live records | **BLOCKED** — no student session; rules also undeployed |
| Student A vs Student B in the live UI | **BLOCKED** — no two student sessions; emulator rules did prove owner isolation |
| Signed-in exam timetable in dark/light and mobile layout | **BLOCKED** — `/exams` is behind sign-in |

---

## 9. Known issues

1. **Rules are not deployed.** Live signed-in exam loads against production Firebase are expected to fail with permission errors until the local `firestore.rules` file is published in a later, explicitly requested deploy.
2. **Signed-in exam UI was not opened in the browser.** Create, edit, delete, countdown cards, Upcoming/Past tabs, empty timetable, and dashboard exam rows still need a credentialed pass after rules deploy.
3. Phase 2 allowed an empty subject and an empty exam time. Phase 5 rules now reject those writes. No live student exam documents were created in this campaign, because the earlier rules were never deployed.
4. Firestore rules check the `YYYY-MM-DD` and `HH:mm` shapes. They do not re-validate impossible calendar dates or confirm that `startsAt` matches the stored date and time. The exam service performs the calendar check and writes `startsAt` itself.
5. The dashboard countdown is calculated when the page renders. The timetable page refreshes the countdown every 30 seconds. A dashboard left open across a start time will not change from `Today` to `Exam started` until reload.
6. If exam loading fails, the dashboard uses the page-level dashboard error rather than a separate exams-section error.
7. Past dates can be saved. The form warns that the date is in the past and does not block the save.
8. Privacy policy copy was not updated in this phase.
9. The public **NOTES** sidebar item remains the existing study-notes link. Exam timetable appears only in signed-in navigation.

---

## 10. Manual testing instructions

1. Start the app with `npm run dev` and open `http://127.0.0.1:5173/`.
2. Confirm Home still loads while signed out.
3. Open `/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY`. Confirm **Preview**, **Open**, guest **Download**, and guest **Save PDF**.
4. Preview `UNIT-1.pdf` and confirm the Drive preview opens, with the download sign-in gate still present, then close it.
5. Open `/search?q=UNIT-1` and `/questions/guaranteed` and confirm the same guest actions.
6. Open `/exams`, `/notes`, and `/dashboard` while signed out and confirm redirect to sign-in.
7. Open `/admin/login` and confirm the administrator form still renders.
8. Toggle dark mode and light mode. Resize to desktop, tablet, and mobile widths.
9. After rules are deployed, sign in as Student A.
10. Open `/exams`. Confirm the empty upcoming state, then add an exam with title, subject, date, and time. Optionally add subject code, venue, and instructions.
11. Confirm the countdown uses Asia/Kolkata: a date five days ahead shows `5 days remaining`, the next day shows `Tomorrow`, and the exam day shows `Today` before the start time and `Exam started` after it.
12. Edit the exam, save a past date, and confirm it appears under **Past** with `Exam completed` and no negative countdown.
13. Delete an exam and confirm the confirmation step is required.
14. Open `/dashboard` and confirm Upcoming Exams shows the next exam, subject, date and time, countdown, and **View complete timetable**. With no upcoming exam, confirm **Add exam**.
15. Try saving without a title, subject, date, or time and confirm the form rejects it.
16. Sign in as Student B and confirm Student A's exams are not visible.
17. Confirm a guest still cannot open the timetable or write exam records.
18. Open `/exams` and `/dashboard` in dark and light themes on desktop and mobile.
19. Confirm bookmarks, personal notes, preview, and the download sign-in gate still work.

---

IMPLEMENTATION COMPLETE WITH ISSUES
