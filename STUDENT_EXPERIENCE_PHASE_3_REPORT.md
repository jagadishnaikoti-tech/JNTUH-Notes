# Student Experience 2.0 — Phase 3 My Learning Dashboard

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**References:** `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`, `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`  
**Scope:** Authenticated `/dashboard` with academic preferences, continue studying, recently viewed, stored progress, saved PDFs, and upcoming exams  
**Out of scope:** Full bookmark UI (Phase 4), exam planner UI (Phase 5), auth providers, Firebase project config, admin dashboard, rules deploy, commit, push, deploy

---

## Verdict

### **IMPLEMENTATION COMPLETE WITH ISSUES**

The protected My Learning Dashboard is implemented and wired to the existing student services. Production build, whitespace check, and emulator rule tests passed. Signed-in dashboard data could not be exercised in the browser because this session had no student credentials, and the Phase 2/3 Firestore rules are still undeployed. Until those rules are published, live dashboard reads and writes against production Firebase will be denied.

---

## 1. Dashboard implementation summary

Authenticated students now have a protected `/dashboard` page titled **My learning**. Guests who open that route are sent to `/signin?next=%2Fdashboard`.

The page loads only the signed-in student's records through the Phase 2 service layer. Firestore is not accessed from the dashboard UI. Academic year and semester are stored in a new owner subcollection, `users/{uid}/preferences/academic`, because the parent `users/{uid}` document remains admin-write-only.

Continue studying and recently viewed use signed-in PDF `view` / `open` / `download` activity. Reopen links use existing subject routes such as `/subject/year1/{folderId}`. Drive URLs are not invented or stored.

Study progress is shown only from saved `progress` documents. Opening a PDF does not mark it complete and does not write a progress row.

Saved PDFs and upcoming exams read the existing bookmark and exam services. Because those management screens are not built yet, empty collections show explanatory empty states rather than a premature Phase 4 or Phase 5 UI.

---

## 2. Sections and functionality completed

### Student Academic Profile

- Displays selected year and semester, or “not selected”.
- Lets the student choose 1st–4th Year and Semester 1 or 2.
- Saves through `saveAcademicPreferences`.
- Links to `/year/{yearId}` when a year is selected.
- Does not change authentication or admin profile logic.

### Continue Studying

- Shows the four most recent activity rows.
- **Open subject** uses the catalog `groupId` / `folderId` and the existing subject route.
- If the catalog entry is missing, the card shows “Subject link unavailable”.

### Recently Viewed

- Lists up to eight recent activity rows with title, subject, year, and last viewed time in `Asia/Kolkata`.
- Loading and empty states are included.

### Study Progress

- Shows opened and marked-done counts from stored `progress` records only.
- No completion percentage is generated from PDF opens.
- Empty state explains that progress appears only after saved study records exist.

### Saved PDFs

- Reads `listBookmarks()`.
- Empty state explains that saved documents appear after bookmarking is added.
- Full bookmark create/remove UI was not implemented.

### Upcoming Exams

- Reads `listExams()` and keeps dates on or after today in `Asia/Kolkata`.
- Displays title, subject, Kolkata-formatted date/time, and a day countdown.
- Empty state explains that dates will appear after a later exam planner exists.
- Full exam create/edit UI was not implemented.

### Navigation and SEO

- Signed-in sidebar, header account menu, sidebar account block, and Account page link to `/dashboard`.
- `/dashboard` is `noindex`, prerendered for refresh, excluded from the sitemap, and disallowed in `robots.txt`.
- Existing public sidebar, header, and admin routes were left in place.

---

## 3. Files created or modified

### Created in Phase 3

- `src/pages/Dashboard.jsx`
- `src/lib/useStudentDashboard.js`
- `src/lib/studentPreferences.js`
- `src/lib/studentCatalog.js`
- `src/components/StudentActivityTracker.jsx`
- `src/styles/student.css`
- `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`

### Modified in Phase 3

- `src/App.jsx` — protected `/dashboard` route and signed-in activity tracker
- `src/main.jsx` — dashboard stylesheet
- `src/components/AuthNav.jsx` — My learning links
- `src/components/Sidebar.jsx` — signed-in My learning item
- `src/pages/Account.jsx` — dashboard link
- `src/lib/meta.js`, `src/lib/seo.js`, `scripts/gen-seo.mjs` — dashboard SEO
- `public/robots.txt` — `Disallow: /dashboard`
- `src/lib/studentData.js` — preference and catalog exports
- `firestore.rules` — owner rules for `preferences/academic`
- `scripts/test-student-data-rules.mjs` — preference isolation and invalid-year checks

### Preserved from Phase 2

- `src/lib/studentDb.js`, `studentTime.js`, `studentBookmarks.js`, `studentNotes.js`, `studentExams.js`, `studentProgress.js`, `studentPractice.js`, `studentActivity.js`
- Phase 1 and Phase 2 reports
- Unrelated untracked campaign reports and screenshots

### Unchanged

- `src/lib/userAuth.js`, `src/context/AuthContext.jsx`, `src/lib/firebase.js`, `src/lib/adminAuth.js`
- Admin pages and admin permissions
- `src/data/resources.json` and Drive URLs
- `package.json`
- Authentication providers and Firebase project configuration

Nothing was committed, pushed, or deployed. Firestore rules were not deployed.

---

## 4. Firestore services and data structures used

Dashboard reads and writes go through `src/lib/studentData.js`. Each helper resolves the Firebase Auth `currentUser.uid` itself. Callers never pass a student id.

| Dashboard section | Service | Path |
| --- | --- | --- |
| Academic profile | `loadAcademicPreferences`, `saveAcademicPreferences` | `users/{uid}/preferences/academic` |
| Continue studying / recently viewed | `listActivity`, `recordActivity` | `users/{uid}/activity/{fileId}` |
| Study progress | `listProgress` | `users/{uid}/progress/{fileId}` |
| Saved PDFs | `listBookmarks` | `users/{uid}/bookmarks/{fileId}` |
| Upcoming exams | `listExams`, `todayInKolkata`, `formatExamInKolkata`, `daysUntilExam` | `users/{uid}/exams/{examId}` |

### New preference document

| Field | Type | Notes |
| --- | --- | --- |
| `yearId` | `1–4` \| `null` | Academic year |
| `semester` | `1` \| `2` \| `null` | Semester |
| `createdAt`, `updatedAt` | timestamp | Server time |

Activity writes happen only while a student is signed in, and only for existing `data-doc-action` values `view`, `open`, and `download`. Tracker failures are ignored so browsing is not interrupted.

Catalog display uses `FILE_RECORDS` keyed by `fileId`. Reopen links require a known `folderId` that still exists in the local resource map.

---

## 5. Security considerations

- `/dashboard` is behind `ProtectedRoute`. That is a UX gate; Firestore rules remain the data boundary.
- Services never accept a caller-supplied uid and never hardcode student ids.
- Preference rules allow read/write only when `request.auth.uid == uid` and the document id is `academic`.
- Year must be null or 1–4. Semester must be null, 1, or 2. Extra fields are rejected.
- Admin custom claims still cannot read another student's subcollections.
- Parent `users/{uid}` writes remain admin-only.
- Dashboard UI does not import Firestore.
- Guest activity is not written.
- Dashboard UI components do not call `saveProgress`, so previewing a PDF cannot mark work complete.
- Rules in this repository are local only. They were not deployed.

Emulator isolation for preferences: Student A can create and read `preferences/academic`. Student B, anonymous visitors, and an admin token cannot read or write that document. Year `9` is rejected.

---

## 6. Responsive and theme testing

Local Vite: `http://127.0.0.1:5173/`

| Check | Result |
| --- | --- |
| Public Select Year page in light theme | **PASS** |
| Public Select Year page in dark theme | **PASS** — `data-theme="dark"`, readable dark surfaces |
| Desktop width 1280 | **PASS** — sidebar and main content both present |
| Tablet width 768 | **PASS** — no horizontal overflow |
| Mobile width 390 | **PASS** — year cards render, no horizontal overflow |
| Dashboard CSS uses theme tokens and stacks cards at `max-width: 820px` | **PASS** in source; signed-in dashboard chrome was not opened |
| Signed-in dashboard in dark/light and mobile/desktop | **BLOCKED** — no student session in this browser |

Dashboard cards use `--color-card`, `--color-border`, `--color-foreground`, and `--color-muted-foreground`, so they follow the existing light/dark tokens once the protected page can be opened.

---

## 7. Regression test results

| Check | Result |
| --- | --- |
| Home and `/years` public browsing | **PASS** |
| PPS subject page lists files | **PASS** |
| PDF preview opens Drive preview iframe | **PASS** |
| Guest Download href is `/signin?next=…` and click reaches that URL | **PASS** |
| `/signin` shows email form and Google button | **PASS** |
| `/signup` shows account form and Google button | **PASS** |
| Guest `/dashboard` redirects to `/signin?next=%2Fdashboard` | **PASS** |
| Guest sidebar does not show My learning | **PASS** |
| `/admin/login` shows administrator sign-in | **PASS** |
| Auth, Firebase config, admin, catalog, and `package.json` diffs | **PASS** — those files were not modified |
| Live student sign-in | **BLOCKED** — no student credentials in this session |
| Signed-in dashboard empty collections | **BLOCKED** — no student session |
| Dashboard data isolated to the signed-in student in the live UI | **BLOCKED** — no two student sessions; emulator rules did prove owner isolation |
| Live admin authenticated dashboard | **BLOCKED** — login page loads; no admin credentials |

`package.json` has no unit-test script. The relevant automated suite is the Firestore emulator rules test.

---

## 8. Build and diff-check results

| Check | Result |
| --- | --- |
| `npm run build` | **PASS** — Vite build + `gen-seo` (78 route documents, sitemap 66 URLs) |
| `git diff --check` | **PASS** — exit 0; Git printed LF/CRLF warnings only |
| Lints on dashboard, hooks, preferences, catalog, tracker, `App.jsx` | **PASS** |
| `firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"` | **PASS** — **74/74** |

`dist/dashboard/index.html` is `noindex, follow`. `/dashboard` is absent from `dist/sitemap.xml`.

---

## 9. Known issues and limitations

1. **Rules are not deployed.** Live signed-in dashboard loads against production Firebase are expected to fail with permission errors until the local `firestore.rules` file is published in a later, explicitly requested deploy.
2. **Signed-in dashboard UI was not opened in the browser.** Empty states, preference save, continue/recent rows, and student isolation in the live UI still need a credentialed pass after rules deploy.
3. Bookmark and exam planner screens are not part of this phase, so those dashboard cards will stay empty until records exist.
4. Progress stays empty until a later flow writes `progress` documents. The dashboard does not infer progress from activity.
5. Continue/recent reopen the subject page, not a dedicated PDF URL. Preview remains the existing subject-page control.
6. Privacy policy copy was not updated in this phase.
7. Parent profile writes remain admin-only; academic preferences live in the new owner subcollection.

---

## 10. Exact manual testing steps

1. Start the app with `npm run dev` and open `http://127.0.0.1:5173/`.
2. Confirm Home, Select Year, and a subject page such as `/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` still load while signed out.
3. Click **Preview** on a PPS file and confirm the Drive preview opens, then close it.
4. Click **Download** while signed out and confirm the browser goes to `/signin?next=…` for the current subject page.
5. Open `/signin` and `/signup` and confirm the email forms and Google buttons render.
6. Open `/dashboard` while signed out and confirm redirect to `/signin?next=%2Fdashboard`.
7. Open `/admin/login` and confirm the administrator form still renders, with no student dashboard chrome.
8. Toggle dark mode and light mode on a public page.
9. Resize to desktop, tablet, and mobile widths and confirm public pages and navigation still work.
10. After rules are deployed, sign in as Student A, open `/dashboard`, and confirm loading then empty states for activity, progress, bookmarks, and exams.
11. Select a year and semester, reload, and confirm the preference remains.
12. Preview or download a PDF while signed in, return to `/dashboard`, and confirm Continue studying / Recently viewed show that file with a subject link.
13. Confirm progress still shows the empty state after only opening a PDF.
14. Sign in as Student B and confirm Student A’s dashboard rows are not visible.
15. Open `/dashboard` in dark and light themes on desktop and mobile.

---

IMPLEMENTATION COMPLETE WITH ISSUES
