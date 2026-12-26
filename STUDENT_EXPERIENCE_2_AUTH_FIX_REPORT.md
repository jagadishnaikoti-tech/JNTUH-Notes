# Student Experience 2.0 — Local Authentication Fix Report

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Scope:** Local Student Experience 2.0 authentication against the Firebase Auth and Firestore emulators  
**Local application URL:** `http://127.0.0.1:5175`

No production Firebase configuration was changed. No Firestore rules were deployed or weakened. Nothing was committed, pushed, or deployed.

---

## Verdict

**LOCAL EMAIL/PASSWORD AUTHENTICATION IS FIXED FOR E2E MODE**

The normal `/signin` page on port `5175` now connects to the local Auth and Firestore emulators when Vite is started with `--mode e2e`. Student A, Student B, and the admin identity can sign in with email and password, persist that session across refresh, and reach the protected Student Experience routes.

Google OAuth is a remaining local limitation. The Auth emulator does not complete Google sign-in. Email/password testing does not depend on Google.

---

## 1. Root cause

The reported failures came from testing the **normal** application entry:

`http://127.0.0.1:5175/signin`

That URL serves `index.html` and `src/main.jsx`. Before this fix, `src/lib/firebase.js` never called `connectAuthEmulator()` or `connectFirestoreEmulator()`.

Port `5175` was already running Vite in `--mode e2e`, so the browser loaded the git-ignored demo config from `.env.e2e.local`:

- `VITE_FIREBASE_PROJECT_ID=demo-jntuh-notes`
- `VITE_FIREBASE_API_KEY=demo-api-key`

Because the shared bootstrap never attached the emulators, the normal sign-in page sent Auth and Firestore traffic to **production Google endpoints** using that demo configuration.

Observed consequences:

1. Email/password sign-in for Student A posted to `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key`.
2. Firestore listened against `firestore.googleapis.com` for `demo-jntuh-notes`.
3. The UI mapped the unrecognised Firebase failure to the generic message **"Something went wrong. Please try again."**
4. Google sign-in showed **"The requested action is invalid."**, which matches an invalid/demo API-key OAuth path against production Google Auth, not a missing emulator account.
5. Student A could not open `/dashboard`, `/notes`, `/exams`, or `/practice`, because authentication never succeeded on the normal `/signin` page.

The emulator accounts themselves were not the cause. Direct Auth emulator REST sign-in for Student A, Student B, and admin succeeded, and the same passwords later worked through the UI after the emulator connection was added.

The earlier local QA harness at `/e2e/student-qa.html` could connect the emulators. Testers using the normal `/signin` URL did not get that connection.

---

## 2. Diagnosis findings

| Check | Result |
| --- | --- |
| Auth emulator listening | `127.0.0.1:9099` |
| Firestore emulator listening | `127.0.0.1:8080` |
| Emulator hub | `127.0.0.1:4400` |
| Emulator command | `firebase --config firebase.e2e.json emulators:start --only firestore,auth --project demo-jntuh-notes` |
| Vite QA server | `vite --mode e2e --host 127.0.0.1 --port 5175 --strictPort` |
| Demo project | `demo-jntuh-notes` |
| Production project | `jntuh-notes-6ef74` remains in `.env.local` |
| Student A emulator sign-in | HTTP 200, UID `lzRlHAahYVLLalP5X0xh4LoHZ0LX` |
| Student B emulator sign-in | HTTP 200, UID `NWHyLnKgo7okrqpJ1fbEPJuWEsUQ` |
| Admin emulator sign-in | HTTP 200, UID `SxDC3tuAYXVwYcZ7wZ6GDaKS0mnk`, claim `admin: true` |
| Generic UI error mapping | Unknown Firebase codes still fall through to `Something went wrong. Please try again.` in `src/lib/userAuth.js` |
| Pre-fix normal `/signin` | Used demo env values, but talked to production Google Auth/Firestore |

`vite.config.js` does not choose Firebase projects. Project selection comes from Vite env files. Default `npm run dev` / port `5173` still loads `.env.local` and production project `jntuh-notes-6ef74`.

---

## 3. Files changed

| File | Change |
| --- | --- |
| `src/lib/firebase.js` | Added an E2E-only, idempotent Auth + Firestore emulator connection inside the shared bootstrap used by the normal app |
| `e2e/student-qa-main.jsx` | Stopped connecting emulators a second time; now relies on the shared bootstrap |
| `e2e/harness-main.jsx` | Same shared-bootstrap change, so the admin harness does not double-connect |

Unchanged by this auth fix:

- `.env.local`
- `.env.e2e.local`
- `firebase.json`
- `.firebaserc`
- `firebase.e2e.json`
- `firestore.rules`
- `vite.config.js`
- Production Google sign-in UI and `src/lib/userAuth.js`

`firestore.rules` already had unrelated uncommitted Student Experience work in the working tree. This auth fix did not edit that file.

---

## 4. Exact emulator configuration

Activation requires **all** of the following:

1. Vite **dev** server (`import.meta.env.DEV`)
2. Vite mode `e2e`
3. Project id exactly `demo-jntuh-notes`
4. Project id is not `jntuh-notes-6ef74`

When those gates pass, `loadAuth()` and `loadFirestore()` connect:

| Service | Host |
| --- | --- |
| Auth emulator | `http://127.0.0.1:9099` |
| Firestore emulator | `127.0.0.1:8080` |
| Rules loaded by emulator | working-tree `firestore.rules` |

Connection is idempotent:

- Auth connects only when `auth.emulatorConfig` is empty.
- Firestore treats an "already connected" error as success, which covers Vite HMR.
- The dedicated harness entries now call `loadFirestore()` / `loadAuth()` and do not call `connect*Emulator` themselves.

After a successful E2E connection, the page sets:

```js
window.__jntuhFirebaseEmulators = {
  projectId: "demo-jntuh-notes",
  auth: "http://127.0.0.1:9099",
  firestore: "127.0.0.1:8080",
  mode: "e2e",
}
```

The gate uses `import.meta.env.DEV` and `import.meta.env.MODE` directly so `vite build` can drop the emulator hosts from the production bundle.

### Local startup used for this verification

```powershell
npx firebase --config firebase.e2e.json emulators:start --only firestore,auth --project demo-jntuh-notes
npx vite --mode e2e --host 127.0.0.1 --port 5175 --strictPort
node scripts/seed-student-emulator.mjs
```

Then open:

`http://127.0.0.1:5175/signin`

Accounts:

| Role | Email | Password |
| --- | --- | --- |
| Student A | `student-a@demo-jntuh-notes.test` | `EmulatorQa-Only-2026` |
| Student B | `student-b@demo-jntuh-notes.test` | `EmulatorQa-Only-2026` |
| Admin | `student-admin@demo-jntuh-notes.test` | `EmulatorQa-Only-2026` |

Default Vite on `5173` / `5174` is **not** the emulator QA server. Those processes were started without `--mode e2e`.

---

## 5. Google sign-in limitation

Google OAuth was left unchanged.

The Firebase Auth emulator can accept email/password identities. It does **not** complete a real Google OAuth popup or redirect. This fix does not attempt to make Google sign-in work locally against the emulator.

That limitation does not block email/password testing:

- The normal `/signin` page still shows **Continue with Google**.
- Student, admin, persistence, guest-redirect, and isolation checks were executed with email/password only.
- Production Google sign-in continues to use the existing production Firebase configuration.

Local Google clicks against the emulator/demo project should not be treated as a production Google QA result.

---

## 6. Tests performed and results

All browser checks below were executed against `http://127.0.0.1:5175` after the emulator connection was added. Results are from the running app, not inferred.

### 6.1 Emulator and account checks

| Test | Result |
| --- | --- |
| Auth emulator reachable on `9099` | PASS |
| Firestore emulator reachable on `8080` | PASS |
| Student A REST sign-in against Auth emulator | PASS |
| Student B REST sign-in against Auth emulator | PASS |
| Admin REST sign-in against Auth emulator | PASS |
| Admin ID token contains `admin: true` | PASS |

### 6.2 Normal `/signin` after the fix

| Test | Result |
| --- | --- |
| `/signin` on port `5175` uses project `demo-jntuh-notes` | PASS |
| `shouldUseLocalFirebaseEmulators()` is true in e2e mode | PASS |
| Page flag reports Auth `http://127.0.0.1:9099` and Firestore `127.0.0.1:8080` | PASS |
| Auth lookup went to `http://127.0.0.1:9099/...`, not production Identity Toolkit | PASS |
| Firestore traffic went to `127.0.0.1:8080` for `demo-jntuh-notes` | PASS |
| Cloud Firestore was not used during the successful Student A session | PASS |
| **Continue with Google** remains on the sign-in form | PASS |

### 6.3 Student A

| Test | Result |
| --- | --- |
| Email/password sign-in from normal `/signin?next=/dashboard` | PASS — landed on `/dashboard`, "Welcome back, Student A" |
| Sign-out | PASS — returned to `/` as a guest |
| Sign-in again | PASS — later re-login from `/signin?next=/notes` succeeded after the production-bundle gate cleanup |
| Persistence after refresh / full navigation | PASS — `/dashboard` and later `/notes` reloads stayed signed in as Student A |
| `/dashboard` | PASS |
| `/notes` | PASS — showed **Student A private note** |
| `/exams` | PASS — showed **PPS mid exam** |
| `/practice` | PASS — PYQ Practice Arena loaded as Student A |

### 6.4 Student B and isolation

| Test | Result |
| --- | --- |
| Email/password sign-in from `/signin?next=/practice` | PASS — landed on `/practice` as Student B |
| Student B `/notes` | PASS — "No notes yet"; Student A private note was absent |
| Student B `/exams` | PASS — "No upcoming exams"; **PPS mid exam** was absent |
| Sign-out | PASS |

### 6.5 Admin

| Test | Result |
| --- | --- |
| Email/password sign-in on the normal student `/signin` page | PASS — `/dashboard` showed "Welcome back, Student QA Admin" |
| Admin `/notes` | PASS — "No notes yet"; Student A private note was absent |
| `/admin/login` with the existing admin session | PASS — redirected to `/admin/dashboard` and showed `student-admin@demo-jntuh-notes.test` |

### 6.6 Guest redirects

| Route | Result |
| --- | --- |
| `/dashboard` | PASS — `/signin?next=%2Fdashboard` |
| `/notes` | PASS — `/signin?next=%2Fnotes` |
| `/exams` | PASS — `/signin?next=%2Fexams` |
| `/practice` | PASS — `/signin?next=%2Fpractice` |

### 6.7 Scripted isolation check

`node scripts/verify-student-emulator-qa.mjs` was executed.

- **19/23** assertions passed.
- Isolation **reads** passed: Student B, admin, and guest could not read Student A's bookmarks, notes, or exams; Student A could not read Student B's bookmark.
- Four **write** assertions failed with `permission-denied`: Student A rewriting own bookmark/note/exam, and Student B rewriting own bookmark.

Those write failures are consistent with re-running `setDoc()` against documents that already exist. The working-tree rules allow create only with create timestamps and reject updates that rewrite `createdAt`. This auth fix did not change rules to make that re-run succeed. Browser isolation still held.

### 6.8 Production safety checks

| Test | Result |
| --- | --- |
| Default Vite `http://127.0.0.1:5173/signin` project id | PASS — `jntuh-notes-6ef74` |
| Default Vite `shouldUseLocalFirebaseEmulators()` | PASS — `false` |
| Default Vite emulator flag | PASS — `window.__jntuhFirebaseEmulators` was unset |
| Default `/signin` Auth/Firestore emulator traffic | PASS — no `127.0.0.1:9099` or `127.0.0.1:8080` requests |
| Default `/signin` Firestore traffic | Production `firestore.googleapis.com` for `jntuh-notes-6ef74` |
| `npm run build` | PASS |
| Production bundle contains `jntuh-notes-6ef74` | PASS |
| Production bundle contains `demo-jntuh-notes` | ABSENT |
| Production bundle contains `127.0.0.1:9099` | ABSENT |
| Production bundle contains `__jntuhFirebaseEmulators` | ABSENT |
| Production bundle contains `demo-api-key` or `EmulatorQa` | ABSENT |
| Production bundle contains `student-qa` | ABSENT |
| `.env.local`, `firebase.json`, `.firebaserc` | Unchanged |
| Production Firebase settings | Unchanged |

`connectAuthEmulator` / `connectFirestoreEmulator` still appear in Firebase SDK chunks. That is SDK library code, not an activated emulator connection.

The first production build after the initial emulator wiring still contained the demo project id and Auth emulator URL because the gate read `env.DEV` from a runtime object. The gate was then switched to direct `import.meta.env` checks, the project was rebuilt, and the second scan is the result recorded above.

Student A email/password login was re-executed on port `5175` after that gate cleanup and still succeeded.

---

## 7. Production safety verification

- Emulator connection activates only in Vite **dev** + mode **`e2e`** + demo project `demo-jntuh-notes`.
- Production `vite build` uses the existing production Firebase web config and dropped the emulator hosts from the app bundle.
- Default local Vite on port `5173` continues to use `.env.local` and production project `jntuh-notes-6ef74`.
- Emulator QA passwords remain in local seed/verify scripts and earlier QA reports. They are not in the production bundle.
- Firestore security rules were not weakened for this fix.
- Production Google sign-in code was not removed.

---

## 8. Remaining blockers

1. **Google sign-in cannot be completed through the Auth emulator.** Use email/password for local Student Experience QA. Production Google OAuth remains a separate production check.
2. **Local emulator QA must use Vite `--mode e2e` on port `5175`.** Ports `5173` and `5174` still follow the default production env path.
3. **`scripts/verify-student-emulator-qa.mjs` write re-runs fail against already-seeded documents.** Isolation reads still passed. Rules were left unchanged.
4. **Generic auth error text remains** for unmapped Firebase codes. After this fix, the original Student A emulator login no longer hits that generic path.

---

## 9. What testers should open

Use:

`http://127.0.0.1:5175/signin`

with the seeded emulator accounts and password above.

That normal sign-in page is now connected to the local emulators in E2E mode. The dedicated harness URL remains available, but it is no longer required for Student Experience email/password testing.
