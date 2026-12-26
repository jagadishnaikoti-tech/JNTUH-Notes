# Student Experience 2.0 — Local Firebase Emulator Authenticated QA Setup

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Scope:** Local-only Auth + Firestore emulator workflow for authenticated Student Experience QA  
**References:** `STUDENT_EXPERIENCE_2_RELEASE_READINESS_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_7_FINAL_QA_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`

No Firestore rules were deployed. No production Firebase configuration was changed. No production accounts were created. Nothing was committed, pushed, or deployed to Vercel.

---

## Verdict

### **READY FOR LOCAL AUTHENTICATED QA**

The local application can now sign in against the Auth emulator and read/write Student Experience records against the Firestore emulator using the working-tree `firestore.rules`. Production defaults remain unchanged. The full Student A / Student B / admin / guest manual checklist is prepared and can be executed on this local setup.

---

## 1. Emulator architecture

The production app still boots through `src/main.jsx` and `src/lib/firebase.js`. Those files do **not** connect to any emulator. Default `npm run dev` continues to use `.env.local` and production project `jntuh-notes-6ef74`.

Authenticated emulator QA uses the existing local-only pattern already used by the admin e2e harness:

1. Start Auth + Firestore emulators with `firebase.e2e.json`.
2. Start Vite with `--mode e2e`, which loads git-ignored `.env.e2e.local`.
3. Open the dedicated student QA HTML entry, which connects both emulators **before** mounting the real `src/App.jsx`.

```
Browser
  └─ http://127.0.0.1:5175/e2e/student-qa.html?path=/dashboard
        ├─ refuses unless Vite mode is e2e
        ├─ refuses unless project id is demo-jntuh-notes
        ├─ refuses production project jntuh-notes-6ef74
        ├─ Auth emulator     127.0.0.1:9099
        └─ Firestore emulator 127.0.0.1:8080
              └─ working-tree firestore.rules
```

`firebase.e2e.json` already declared:

- Firestore emulator port `8080`
- Auth emulator port `9099`
- rules file `firestore.rules`

The emulator process loaded:

`C:\Users\vijay\Downloads\New folder\firestore.rules`

with project id `demo-jntuh-notes`.

This setup does **not** change the production Firebase architecture. `src/lib/firebase.js` was left untouched because the existing app already supports a separate local harness entry.

---

## 2. Files changed

New local-only files:

| File | Role |
| --- | --- |
| `e2e/student-qa.html` | Local student QA HTML entry |
| `e2e/student-qa-main.jsx` | Connects Auth + Firestore emulators, then mounts the real app |
| `scripts/seed-student-emulator.mjs` | Creates Student A, Student B, and admin identities in the Auth emulator |
| `scripts/verify-student-emulator-qa.mjs` | Authenticated isolation checks using real emulator Auth tokens |
| `STUDENT_EXPERIENCE_2_LOCAL_EMULATOR_QA_REPORT.md` | This report |

Unchanged production/runtime files:

- `src/lib/firebase.js`
- `src/main.jsx` (already carried the earlier Student Experience `student.css` import; this phase did not edit it)
- `.env.local`
- `.env.example`
- `.env.e2e.local`
- `firebase.json`
- `.firebaserc`
- `firebase.e2e.json`
- `vercel.json`
- `package.json`
- `firestore.rules`

Existing uncommitted Student Experience work was preserved. Nothing was staged.

---

## 3. Local-only configuration

| Item | Value |
| --- | --- |
| Emulator project | `demo-jntuh-notes` |
| Vite mode | `e2e` |
| Demo web config | `.env.e2e.local` (git-ignored via `*.local`) |
| Production web config | `.env.local` remains `jntuh-notes-6ef74` |
| Auth emulator | `http://127.0.0.1:9099` |
| Firestore emulator | `127.0.0.1:8080` |
| Rules | working-tree `firestore.rules` |
| QA URL | `http://127.0.0.1:5175/e2e/student-qa.html?path=/signin` |

Activation is explicit:

- Emulators start only when the Firebase CLI is launched with `firebase.e2e.json` and `--project demo-jntuh-notes`.
- The QA entry runs only in Vite **dev** mode **`e2e`**.
- The QA entry refuses any project id other than `demo-jntuh-notes`.
- Production `vite build` does not include `e2e/student-qa.html`. The production bundle contained no `student-qa`, `__studentEmulatorQa`, or `demo-jntuh-notes` strings.

`.env.e2e.local` already existed from the earlier admin harness and was reused as-is:

- `VITE_FIREBASE_PROJECT_ID=demo-jntuh-notes`
- empty `VITE_FIREBASE_MEASUREMENT_ID`

Do **not** open `http://127.0.0.1:5175/` for emulator QA. That URL serves the normal `index.html` / `src/main.jsx` entry, which does not connect to the emulators.

Do **not** use the existing default Vite servers on ports `5173` / `5174` for this QA. Those processes were started without `--mode e2e` and still follow the production `.env.local` path.

---

## 4. Startup instructions

Use four local steps. Keep the emulator and Vite windows open during QA.

### 4.1 Start emulators

```powershell
npx firebase --config firebase.e2e.json emulators:start --only firestore,auth --project demo-jntuh-notes
```

Confirm:

- Firestore: `http://127.0.0.1:8080`
- Auth: `http://127.0.0.1:9099`
- Hub: `http://127.0.0.1:4400`

### 4.2 Seed local test identities

```powershell
node scripts/seed-student-emulator.mjs
```

The script forces:

- `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`
- `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`
- project `demo-jntuh-notes`

It refuses to run if those emulators are down.

### 4.3 Optional isolation verification

```powershell
node scripts/verify-student-emulator-qa.mjs
```

### 4.4 Start the local QA app

Port `5173` was already in use, so this setup used `5175`:

```powershell
npx vite --mode e2e --host 127.0.0.1 --port 5175 --strictPort
```

Open:

```text
http://127.0.0.1:5175/e2e/student-qa.html?path=/signin
```

Useful entry paths:

- `/signin`
- `/dashboard`
- `/notes`
- `/exams`
- `/practice`
- `/admin/login`

After the harness loads, navigate with in-app links. A full browser refresh of `/dashboard` leaves the harness and loads the normal app entry. Re-open the `student-qa.html?path=...` URL after any full reload.

Google sign-in is not part of this emulator workflow. Use email/password.

---

## 5. Test account setup instructions

These identities exist only in the local Auth emulator. They are not production accounts.

| Role | Email | Password | Admin claim |
| --- | --- | --- | --- |
| Student A | `student-a@demo-jntuh-notes.test` | `EmulatorQa-Only-2026` | No |
| Student B | `student-b@demo-jntuh-notes.test` | `EmulatorQa-Only-2026` | No |
| Admin | `student-admin@demo-jntuh-notes.test` | `EmulatorQa-Only-2026` | Yes (`admin: true`) |

Seed result from this session:

| Role | UID |
| --- | --- |
| Student A | `lzRlHAahYVLLalP5X0xh4LoHZ0LX` |
| Student B | `NWHyLnKgo7okrqpJ1fbEPJuWEsUQ` |
| Admin | `SxDC3tuAYXVwYcZ7wZ6GDaKS0mnk` |

UIDs are emulator-generated and will change if the Auth emulator is restarted. Re-run the seed script after a restart, then use the emails above.

Admin sign-in uses `/admin/login`. Student sign-in uses `/signin`. The student accounts are created with no admin claim. The admin account is created with `admin: true` through the Auth emulator Admin SDK path, which does not need a production service-account key.

---

## 6. Security verification

Authenticated emulator checks used real Auth emulator sign-in, not mock tokens.

Command:

```powershell
node scripts/verify-student-emulator-qa.mjs
```

Result: **23/23 PASS**

Covered:

- Student A can write and read own bookmarks, notes, and exams
- Student B cannot read or write Student A bookmarks, notes, or exams
- Admin cannot read Student A bookmarks, notes, or exams
- Guest cannot read or write Student A bookmarks, notes, or exams
- Student B can write an own bookmark
- Student A cannot read Student B's bookmark

Browser smoke checks on the harness:

| Check | Result |
| --- | --- |
| Harness reported `demo-jntuh-notes`, Firestore `127.0.0.1:8080`, Auth `http://127.0.0.1:9099`, mode `e2e` | PASS |
| Guest `/dashboard` redirected to `/signin?next=%2Fdashboard` | PASS |
| Student A signed in and opened `/dashboard` | PASS |
| Student A dashboard showed the emulator exam and saved PDF created by the isolation script | PASS |
| Student A `/notes` showed `Student A private note` | PASS |
| Guest `/notes` redirected to `/signin?next=%2Fnotes` | PASS |
| Student B `/notes` showed `No notes yet` and did not show Student A's note | PASS |
| Student B `/dashboard` did not show Student A's `PPS mid exam` | PASS |
| Student B opening `/admin/dashboard` was sent to `/admin/login` with "That account is not an authorized administrator." | PASS |
| Admin signed in and opened `/admin/dashboard` | PASS |
| Admin overview did not display Student A's private note | PASS |

The earlier mock-token rules suite was not re-run in this phase because ports `8080`/`9099` were occupied by the long-running QA emulators. Isolation was re-checked with real emulator Auth identities instead.

---

## 7. Production isolation verification

| Check | Result |
| --- | --- |
| `.env.local` still points at `jntuh-notes-6ef74` | PASS |
| `.env.e2e.local` still points at `demo-jntuh-notes` | PASS |
| `src/lib/firebase.js` still has no emulator connection | PASS |
| `src/main.jsx` still has no emulator connection | PASS |
| `firebase.json` / `.firebaserc` unchanged | PASS |
| Default Vite on `5173` left running and unused for this QA | PASS |
| Production rules deploy | Not run |
| Production account creation | Not run |
| Vercel deploy | Not run |
| Git commit / push | Not run |

The QA harness throws before mounting the app if the configured project is `jntuh-notes-6ef74` or any id other than `demo-jntuh-notes`.

Admin dashboard analytics in the emulator recorded local page views for `/dashboard`, `/notes`, and `/signin`. Those writes landed in the emulator, which is the expected local analytics path when measurement is disabled and Firestore is emulator-backed.

---

## 8. Build results

| Command | Result |
| --- | --- |
| `npm run build` | **PASS**. Vite built 1697 modules. `gen-seo` wrote 81 route documents and a 66-URL sitemap. |
| `git diff --check` | **PASS**. Exit code 0. Git printed LF/CRLF warnings only. |
| Production bundle search for `student-qa`, `__studentEmulatorQa`, `demo-jntuh-notes` | **PASS**. No matches. |
| `dist/e2e` | Absent |

`npm run build` uses production mode and does not activate the emulator QA entry.

---

## 9. Manual authenticated testing checklist

Run this only on the harness URL. Use the seeded emulator accounts. Do not use production student credentials.

### Student A

1. Open `http://127.0.0.1:5175/e2e/student-qa.html?path=/signin`.
2. Sign in as `student-a@demo-jntuh-notes.test`.
3. Open `/dashboard`. Confirm the page belongs to Student A.
4. Save a year and semester, refresh through the harness URL, and confirm the values persist.
5. From a subject page, Search, Questions, and Preview, save the same PDF. Confirm only one Saved PDFs row appears.
6. Remove that save from the dashboard and from the preview modal.
7. Create a note, edit it, attach a PDF, enter a page number, then delete it only after Confirm delete.
8. Create an exam for today and one for a past date. Confirm Upcoming/Past tabs, Kolkata labels, countdown, and the dashboard upcoming exam.
9. Edit and delete an exam.
10. Open `/practice`, start a session, refresh through the harness, and confirm the timer continues from stored timestamps.
11. Resume, finish, optionally save a self-assessment, and confirm history plus dashboard practice stats.
12. Refresh through the harness and confirm Student A's saved data is still present.

### Student B

1. Sign out.
2. Sign in as `student-b@demo-jntuh-notes.test`.
3. Confirm Student B dashboard, notes, exams, and practice history do not show Student A's records.
4. Open Student A's practice session URL `/practice/session/{studentASessionId}` if a session id is known. Student B must not see Student A's paper or timer as Student B's session.
5. Confirm Student B can create Student B's own note/bookmark/exam.

### Admin

1. Sign out of the student session.
2. Open `/admin/login` through the harness and sign in as `student-admin@demo-jntuh-notes.test`.
3. Confirm `/admin/dashboard` loads.
4. Confirm the admin UI does not display Student A notes, bookmarks, exams, or practice sessions.
5. Optional: while signed in as admin, confirm a direct emulator read of `users/{studentAUid}/notes` is permission-denied. The isolation script already checks this.

### Guest

1. Sign out.
2. Open `/dashboard`, `/notes`, `/exams`, and `/practice` through the harness. Each route must redirect to sign-in.
3. Confirm a guest cannot write private student records. The isolation script already checks guest permission-denied.

### After QA

Stop the emulator and the `5175` Vite process when finished. Leave the pre-existing `5173` / `5174` servers alone unless they were started for this work.

---

## 10. Remaining blockers

These items do not block starting local authenticated QA. They remain for the later production release:

1. The full Student A CRUD / practice checklist still needs to be executed manually on this emulator setup.
2. Production Firestore rules are still undeployed.
3. Production authenticated testing against `jntuh-notes-6ef74` is still out of scope until rules are published under a separate approval.
4. Google sign-in cannot be completed on the Auth emulator.
5. A full page reload of an in-app path leaves the harness; testers must re-open `student-qa.html?path=...`.
6. Default local Vite on port `5173` still talks to production Firebase if someone signs in there.

---

## Final verdict

### **READY FOR LOCAL AUTHENTICATED QA**
