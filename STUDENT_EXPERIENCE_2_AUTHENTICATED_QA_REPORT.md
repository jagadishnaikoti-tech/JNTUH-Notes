# Student Experience 2.0 — Final Authenticated QA Report

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Scope:** Final authenticated QA summary for local Student Experience 2.0  
**Application URL used for local authenticated QA:** `http://127.0.0.1:5175`

This report records two different kinds of evidence:

- **Manually reported browser results**, supplied as completed successful tests.
- **Automated and previously executed evidence**, taken from earlier reports and previously run emulator/build checks.

This reporting pass did not modify application source, Firestore rules, Firebase settings, or Vercel settings. Nothing was committed, pushed, or deployed. No new browser session was executed while writing this report. No screenshots were captured for this authenticated QA report.

---

## 1. Executive summary

Local Student Experience 2.0 authenticated QA is complete for email/password emulator testing.

The previously blocked local sign-in path is fixed: normal `/signin` on port `5175` connects to the Auth and Firestore emulators in Vite `--mode e2e`. The corrected authenticated emulator suite passed **31/31**, including a repeat run. The Firestore rules suite passed **90/90**. Production build and emulator-isolation checks passed.

The manual browser checklist covering dashboard, bookmarks, notes, exams, practice, Student B isolation, and admin restrictions was reported as **PASS**.

Google OAuth was **not** successfully tested through the emulator. Production Student Experience rules remain undeployed. Those items stay outside a local authenticated PASS and continue to block production release.

---

## 2. Testing environment

| Item | Value |
| --- | --- |
| Local app | `http://127.0.0.1:5175` |
| Vite mode | `e2e` |
| Demo Firebase project | `demo-jntuh-notes` |
| Auth emulator | `127.0.0.1:9099` |
| Firestore emulator | `127.0.0.1:8080` |
| Emulator hub | `127.0.0.1:4400` |
| Rules loaded by emulator | working-tree `firestore.rules` |
| Production Firebase project | `jntuh-notes-6ef74` |
| Default local Vite | ports `5173` / `5174`, production `.env.local` path |
| Student A | `student-a@demo-jntuh-notes.test` |
| Student B | `student-b@demo-jntuh-notes.test` |
| Admin | `student-admin@demo-jntuh-notes.test` |

Local authenticated QA uses email/password identities in the Auth emulator. It does not use production Firebase accounts.

Referenced reports:

- `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`
- `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`
- `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`

---

## 3. Manual browser test cases

**Evidence type:** manually reported results.  
**This reporting pass did not re-execute these browser journeys.**  
**Screenshots:** none were captured for this authenticated QA report.

The following cases were reported as completed successfully on the local authenticated app.

### 3.1 Student Dashboard

| Case | Reported result |
| --- | --- |
| Dashboard opened successfully after Student A login | PASS |

### 3.2 PDF bookmarks

| Case | Reported result |
| --- | --- |
| Bookmarking a PDF worked | PASS |
| Saved PDF appeared in the Dashboard | PASS |

### 3.3 Personal notes

| Case | Reported result |
| --- | --- |
| Create note | PASS |
| Edit note | PASS |
| Refresh persistence | PASS |
| Delete note | PASS |

### 3.4 Exam countdown and timetable

| Case | Reported result |
| --- | --- |
| Create exam | PASS |
| Countdown | PASS |
| Edit exam | PASS |
| Refresh persistence | PASS |
| Delete exam | PASS |

### 3.5 PYQ Practice Arena

| Case | Reported result |
| --- | --- |
| Start practice | PASS |
| PDF opening | PASS |
| Timer | PASS |
| Resume after refresh | PASS |
| Finish session | PASS |
| Session summary and Dashboard history | PASS |

### 3.6 Account isolation and admin

| Case | Reported result |
| --- | --- |
| Student B could not access Student A's private data | PASS |
| Admin dashboard worked | PASS |
| Admin could not access Student A's private notes or exams | PASS |

These manual results are recorded as reported. They are not treated as newly executed evidence in this reporting pass.

---

## 4. Automated security test results

**Evidence type:** previously executed automated tests, recorded in `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`.

| Suite | Command | Result |
| --- | --- | --- |
| Authenticated emulator suite | `node scripts/verify-student-emulator-qa.mjs` | **31/31 PASS** |
| Firestore rules suite | `node scripts/test-student-data-rules.mjs` | **90/90 PASS** |
| Authenticated repeat run | `node scripts/verify-student-emulator-qa.mjs` | **31/31 PASS** |
| Authenticated restore run after the rules suite cleared emulator data | `node scripts/verify-student-emulator-qa.mjs` | **31/31 PASS** |

The earlier auth-fix run of the verification script was **19/23 PASS**. That failure was later shown to be a script issue: `setDoc()` rewrote immutable `createdAt` on existing documents. The rules themselves were not weakened. After the script was corrected, the authenticated suite passed 31/31.

Automated coverage includes:

- Student A create, read, and valid update of own bookmarks, notes, and exams
- Denial of `createdAt` rewrites
- Student B isolation from Student A records
- Admin denial of Student A private records
- Guest denial of protected student records
- Student B create/update of own bookmark, plus Student A denial of that bookmark
- Broader rules-suite isolation across bookmarks, notes, exams, progress, practice sessions, activity, and academic preferences

These automated results use emulator identities. They support, but do not replace, the manually reported browser journeys.

---

## 5. Account isolation results

### 5.1 Manually reported isolation

| Case | Reported result |
| --- | --- |
| Student B could not access Student A's private data | PASS |
| Admin could not access Student A's private notes or exams | PASS |
| Admin dashboard worked | PASS |

### 5.2 Previously executed browser isolation from the auth-fix report

**Evidence type:** browser checks executed during the local authentication fix, recorded in `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`.

| Case | Result |
| --- | --- |
| Student A signed in with email/password and opened `/dashboard`, `/notes`, `/exams`, and `/practice` | PASS |
| Student B signed in and did not see Student A's private note or exam | PASS |
| Admin signed in, opened the student dashboard, and did not see Student A's private note | PASS |
| Admin session reached `/admin/dashboard` | PASS |
| Guest visits to `/dashboard`, `/notes`, `/exams`, and `/practice` redirected to `/signin` | PASS |

### 5.3 Automated isolation

| Case | Result |
| --- | --- |
| Student B cannot read or write Student A bookmarks, notes, or exams | PASS — authenticated suite 31/31 |
| Admin cannot read Student A bookmarks, notes, or exams | PASS — authenticated suite 31/31 |
| Guest cannot read or write Student A bookmarks, notes, or exams | PASS — authenticated suite 31/31 |
| Student A cannot read Student B bookmark | PASS — authenticated suite 31/31 |
| Rules suite owner isolation, including admin read denial | PASS — 90/90 |

---

## 6. Production safety checks

**Evidence type:** previously executed checks recorded in `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`.

| Check | Result |
| --- | --- |
| Production build `npm run build` | PASS |
| Production bundle contains production project `jntuh-notes-6ef74` | PASS |
| Production bundle does not contain demo project `demo-jntuh-notes` | PASS |
| Production bundle does not contain Auth emulator host `127.0.0.1:9099` | PASS |
| Production bundle does not contain emulator QA password or `demo-api-key` | PASS |
| Default Vite `5173` uses production project `jntuh-notes-6ef74` | PASS |
| Default Vite `5173` does not enable local emulator gates | PASS |
| Default Vite `5173` does not contact Auth/Firestore emulator ports | PASS |
| `.env.local`, `firebase.json`, and `.firebaserc` unchanged by the auth fix | PASS |
| Production Firebase settings unchanged | PASS |
| Firestore rules not weakened to make tests pass | PASS |

Emulator connection remains gated to Vite dev mode `e2e` and demo project `demo-jntuh-notes`. Production builds continue to use the existing production Firebase configuration.

---

## 7. Known limitations

1. **Google OAuth was not tested successfully in the emulator.** The Auth emulator does not complete Google sign-in. Local Student Experience QA used email/password only. Production Google sign-in remains a separate production check.
2. **No screenshots were captured** for this authenticated QA report. Manual PASS results are recorded from the reported checklist, not from image evidence.
3. **This reporting pass did not re-run the manual browser journeys.** Those results are included as manually reported.
4. **Local emulator QA requires Vite `--mode e2e` on port `5175`.** Default ports `5173` and `5174` still follow the production `.env.local` path.
5. **The Firestore rules suite clears emulator data.** After that suite, the authenticated verification script must be re-run to restore real-UID Student A fixtures.
6. **Generic auth error text remains** for unmapped Firebase codes. The original local Student A login failure no longer depends on that path after the emulator connection fix.
7. **Release-readiness residual rule notes remain**, including practice create validation gaps recorded in `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`. Those are not owner-isolation failures.

---

## 8. Remaining blockers

These items remain open for production release. They are not local email/password QA failures.

1. Student Experience Firestore rules are still local and undeployed to production project `jntuh-notes-6ef74`.
2. Production signed-in journeys have not been executed against published production rules.
3. Google OAuth completion remains untested in the emulator and still needs a production check.
4. The working tree remains uncommitted and mixed with unrelated reports and screenshots.
5. Production Vercel environment variables and the live published ruleset were not re-verified in this report.
6. Frontend deploy before rules publish would still leave signed-in students on permission-denied reads and writes.

Local blockers previously listed in the release-readiness audit have since been addressed for emulator QA:

- The normal local `/signin` page can now connect to the emulators in E2E mode.
- Local authenticated email/password browser testing was reported complete.
- The authenticated emulator verification script now passes 31/31.

---

## 9. Final QA verdict

### Local authenticated QA: **PASS WITH LIMITATIONS**

Email/password Student Experience journeys on the local emulator are supported by:

- manually reported browser PASS results for dashboard, bookmarks, notes, exams, practice, isolation, and admin restrictions
- previously executed local sign-in and isolation browser checks
- automated authenticated suite **31/31 PASS**
- Firestore rules suite **90/90 PASS**
- authenticated repeat run **31/31 PASS**
- production build and emulator isolation checks **PASS**

Limitations: Google OAuth was not successfully tested in the emulator, no screenshots were captured, and this reporting pass did not re-execute the manual browser checklist.

### Production release: **NOT READY**

Production remains blocked until Student Experience rules are published to the approved production target, production signed-in journeys are retested, Google sign-in is verified in production, and the release tree is scoped for commit and deploy.

No application source, Firestore rules, Firebase settings, or Vercel settings were changed while preparing this report.
