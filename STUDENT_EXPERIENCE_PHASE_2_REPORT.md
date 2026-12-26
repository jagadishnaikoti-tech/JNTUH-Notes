# Student Experience 2.0 — Phase 2 Secure Data Foundation

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Reference:** `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`  
**Scope:** Firestore architecture, owner security rules, reusable data services, Asia/Kolkata exam timestamps  
**Out of scope:** Dashboard / bookmark / notes / exam / PYQ UI, auth provider changes, Firebase config, Drive URLs, deploy, commit, push

---

## Verdict

### **IMPLEMENTATION COMPLETE**

Student-owned Firestore collections, field-validated owner rules, and a reusable service layer are in place. Emulator rule tests ran against `demo-jntuh-notes` and passed **66/66**. Production rules were **not** deployed, as required by this phase.

---

## 1. Firestore architecture

Personal study data is stored under the signed-in student's existing parent document:

```
users/{uid}
  bookmarks/{fileId}
  notes/{noteId}
  exams/{examId}
  progress/{fileId}
  practiceSessions/{sessionId}
  activity/{fileId}
```

- `{uid}` is the Firebase Auth uid. Services never accept a caller-supplied uid.
- Resource references use the existing catalog `fileId` / `folderId`. Drive URLs are not stored.
- Title, subject, year and path are snapshots only, so a later catalog change does not break saved rows.
- The parent `users/{uid}` document keeps the previous contract: owner read, admin-only write.
- Admin custom claims do **not** open another student's subcollections.

`firestore.indexes.json` was left empty. Owner lists are read as a single subcollection and sorted in the client, matching the existing channels/alerts convention.

---

## 2. Collection structures

### `users/{uid}/bookmarks/{fileId}`

| Field | Type | Notes |
| --- | --- | --- |
| `fileId` | string | Must equal the document id |
| `title` | string | 1–300 |
| `ext`, `path`, `groupId`, `folderId`, `subject` | string | Optional snapshots |
| `yearId` | int \| null | 1–4 |
| `createdAt`, `updatedAt` | timestamp | Server time |

### `users/{uid}/notes/{noteId}`

| Field | Type | Notes |
| --- | --- | --- |
| `kind` | `note` \| `page-ref` | Page refs require `fileId` + `pageNumber` |
| `fileId` | string | Optional for free notes |
| `pageNumber` | int \| null | 1–5000 |
| `title` | string | ≤200 |
| `body` | string | ≤4000, private |
| `yearId`, `subject` | optional | |
| `createdAt`, `updatedAt` | timestamp | |

### `users/{uid}/exams/{examId}`

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | 1–160 |
| `examDate` | `YYYY-MM-DD` | Asia/Kolkata calendar date |
| `examTime` | `HH:mm` \| `""` | Optional |
| `timeZone` | `Asia/Kolkata` | Required exact value |
| `startsAt` | timestamp | UTC instant derived from the Kolkata date/time |
| `subject`, `yearId`, `folderId`, `notes` | optional | |
| `createdAt`, `updatedAt` | timestamp | |

### `users/{uid}/progress/{fileId}`

`fileId`, `status` (`opened` \| `done`), optional `yearId` / `subject`, timestamps.

### `users/{uid}/practiceSessions/{sessionId}`

PDF practice only in this foundation:

- `mode` must be `pdf`
- `fileId`, `title`, `startedAt`, `status` (`in-progress` \| `completed` \| `abandoned`)
- optional `endedAt`, `durationSec`, `selfScore`, `selfScoreMax`
- answer keys and marking schemes are rejected by `keys().hasOnly(...)`

### `users/{uid}/activity/{fileId}`

Last view/open/download per catalog file: `action` (`view` \| `open` \| `download`), `viewedAt`, snapshots, timestamps. The activity service keeps the newest 30 rows.

---

## 3. Security-rule changes

File: `firestore.rules`

Existing analytics, channels, settings and parent `users/{uid}` rules were preserved. Nested matches were added under `users/{uid}` only. There is no recursive `/{document=**}` grant.

Owner checks use `request.auth.uid == uid`.

| Action | Rule |
| --- | --- |
| Read / list / delete own subcollection docs | Signed-in owner |
| Create / update own docs | Owner + field whitelist + server timestamps |
| Read another student's records | Denied |
| Unauthenticated access | Denied |
| Student write to `channels`, `settings/public`, `analyticsDaily`, `users/{uid}` | Denied |
| Admin analytics / channels / settings | Unchanged |
| Admin read of student notes/bookmarks/exams | Denied |

Validation includes required keys, types, string limits, Drive-style resource ids, year ids, exam date/time patterns, and immutable `createdAt` / `fileId` where applicable.

These rules are **local only** until a later deploy. The live site still uses whatever rules are currently published in Firebase.

---

## 4. Service files created

| File | Role |
| --- | --- |
| `src/lib/studentDb.js` | Auth uid resolution, `{ ok, data, error, code }` results, shared CRUD helpers |
| `src/lib/studentBookmarks.js` | Save / list / remove bookmarks |
| `src/lib/studentNotes.js` | Private note and page-ref CRUD |
| `src/lib/studentExams.js` | Exam CRUD with Kolkata `startsAt` |
| `src/lib/studentProgress.js` | Per-file opened/done progress |
| `src/lib/studentPractice.js` | PDF practice session start/finish/history |
| `src/lib/studentActivity.js` | Recently viewed activity, capped at 30 |
| `src/lib/studentTime.js` | Asia/Kolkata date helpers |
| `src/lib/studentData.js` | Barrel export for later UI phases |
| `scripts/test-student-data-rules.mjs` | Emulator rules suite |

Unauthenticated calls return `code: "unauthenticated"` and do not write. No UI screens were added.

---

## 5. Timezone handling

- Canonical zone: `Asia/Kolkata` (UTC+05:30, no DST).
- Store `examDate` + optional `examTime` as calendar values.
- Store `startsAt` as the corresponding UTC timestamp.
- Do not parse `YYYY-MM-DD` with `new Date("YYYY-MM-DD")`.
- Missing time defaults to `00:00` IST.
- Check: `2026-12-24 10:00` IST → `2026-12-24T04:30:00.000Z`.

---

## 6. Security test results

Emulator was available (`firebase` CLI 15.34.0, Java 24, Firestore emulator). Tests used the demo project only:

```
firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"
```

**Result: 66/66 passed.**

Covered:

- Student A create/read/list/update/delete own records in all six collections
- Student B cannot read, list, write, update or delete Student A records
- Unauthenticated read/write rejected
- Admin cannot read Student A personal records
- Invalid payloads rejected (extra URL field, oversized note, non-Kolkata timezone, stored answers)
- Student cannot write channels, settings, analyticsDaily, or profile documents
- Admin can still write channels and profile documents
- Active channels remain publicly readable
- Student A can still read own profile; Student B cannot

Firestore security for this foundation **was** verified on the emulator. It is **not** verified on production because rules were not deployed.

---

## 7. Build results

| Check | Result |
| --- | --- |
| `npm run build` | **PASS** — Vite build + `gen-seo` (77 route documents) |
| `git diff --check` | **PASS** |
| Lints on new `src/lib/student*.js` | **PASS** |

---

## 8. Regression results

Auth, Google Sign-In, Firebase config, Drive URLs, PDF preview, and download-gate source were not modified (`git diff` empty for those files).

Local Vite `http://127.0.0.1:5173/`:

| Check | Result |
| --- | --- |
| Home / year cards / public browsing | **PASS** |
| PPS subject page lists files | **PASS** |
| PDF preview modal opens and closes | **PASS** |
| Guest Download href is `/signin?next=…` | **PASS** |
| `/signin` shows email form and Google button | **PASS** |
| `/admin/login` shows administrator sign-in | **PASS** |
| Live email/password or Google sign-in | **BLOCKED** — no student test credentials in this session |
| Live admin authenticated dashboard | **BLOCKED** — no admin credentials; login page itself loads |

---

## 9. Known limitations

1. Rules are not deployed. Production still enforces the previously published ruleset.
2. Parent `users/{uid}` writes remain admin-only. Existing `ensureUserProfile` writes stay best-effort.
3. No dashboard, bookmark, notes, exam or practice UI yet. Services are unused by screens until a later phase.
4. Practice sessions are PDF-only. Interactive scoring still needs a manually structured bank.
5. Live credentialed sign-in was not executed.
6. Privacy policy copy is unchanged; personal-data wording should be updated when the UI starts writing notes and exams.
7. Pre-existing rules/docs drift remains: `docs/AUTH.md` describes student profile writes, and older alert tests expect an `alerts` match that is not in the current rules file. This phase did not restore those unrelated blocks.

---

## 10. Exact changed files

**Modified**

- `firestore.rules`

**Created**

- `src/lib/studentDb.js`
- `src/lib/studentTime.js`
- `src/lib/studentBookmarks.js`
- `src/lib/studentNotes.js`
- `src/lib/studentExams.js`
- `src/lib/studentProgress.js`
- `src/lib/studentPractice.js`
- `src/lib/studentActivity.js`
- `src/lib/studentData.js`
- `scripts/test-student-data-rules.mjs`
- `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`

**Unchanged**

- `src/lib/userAuth.js`, `src/context/AuthContext.jsx`, `src/lib/firebase.js`, `src/lib/adminAuth.js`
- `src/data/resources.json` and Drive URLs
- `package.json` (no packages installed)
- `firestore.indexes.json`
- Unrelated untracked campaign reports and screenshots

Nothing was committed, pushed, or deployed.

---

IMPLEMENTATION COMPLETE
