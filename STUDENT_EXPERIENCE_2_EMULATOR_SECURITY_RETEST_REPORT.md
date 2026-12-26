# Student Experience 2.0 — Emulator Security Retest Report

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Scope:** Correct the local emulator verification script so create and update behavior match the existing Firestore rules  
**Related report:** `STUDENT_EXPERIENCE_2_AUTH_FIX_REPORT.md`

Authentication code was not modified. Firestore rules were not weakened. Production Firebase configuration was not changed. Nothing was committed, pushed, or deployed.

---

## Verdict

**EMULATOR SECURITY RETEST PASSED**

The original verification script reported **19/23 PASS**. After the script was corrected to distinguish creates from updates, the authenticated emulator suite passed **31/31**. The existing rules suite also passed **90/90**. A final authenticated re-run after that suite again passed **31/31**.

---

## 1. Root cause

`scripts/verify-student-emulator-qa.mjs` used one `setDoc()` call for every owner write:

```js
setDoc(doc(..., collection, id), payload)
```

Each payload included a fresh `createdAt: serverTimestamp()`.

That is valid only for **create**. After the first successful run, the same document ids already existed:

| Collection | Document id |
| --- | --- |
| `bookmarks` | `1KZpMIuNQxNsAPJsmWdv8qM4oPoH67CIf` |
| `notes` | `noteStudentA01` |
| `exams` | `examStudentA01` |
| Student B `bookmarks` | `1KZpMIuNQxNsAPJsmWdv8qM4oPoH67CIf` |

A later `setDoc()` against an existing document is an **update**. The working-tree rules require:

- create: `createdAt == request.time` and `updatedAt == request.time`
- update: `createdAt` unchanged and `updatedAt == request.time`

Rewriting `createdAt` during update is denied. The four failing assertions were therefore testing updates with a create payload.

The earlier auth-fix run already showed this pattern. This retest reproduced it before any script change.

### Pre-fix run

Command:

```powershell
node scripts/verify-student-emulator-qa.mjs
```

Result: **19/23 PASS**

| Failing assertion | Firestore evaluation | Why it failed |
| --- | --- | --- |
| Student A can write own bookmarks | update rule `L206` false | Existing bookmark; `setDoc()` rewrote `createdAt` |
| Student A can write own notes | update rule `L245` false | Existing note; `setDoc()` rewrote `createdAt` |
| Student A can write own exams | update rule `L286` false | Existing exam; `setDoc()` rewrote `createdAt` |
| Student B can write own bookmark | update rule `L206` false | Existing Student B bookmark; same create payload used as an update |

Isolation reads still passed. The rules were behaving as designed. The script was not.

The original labels also mixed create and update under the generic phrase "can write". They did not separately assert valid updates or immutable `createdAt`.

---

## 2. Rules inspected

Owner student records live under `users/{uid}` in `firestore.rules`.

Relevant invariants left unchanged:

- Only the owner UID in the path may read or write that student's bookmarks, notes, and exams.
- An `admin` claim does not grant access to another student's private records.
- Guests cannot read or write those records.
- Create requires server timestamps for `createdAt` and `updatedAt`.
- Update requires `createdAt` to remain equal to the existing value.
- Bookmark updates also keep `fileId` unchanged.

No rule text was edited for this retest.

---

## 3. Files changed

| File | Change |
| --- | --- |
| `scripts/verify-student-emulator-qa.mjs` | Split create and update checks; preserve `createdAt` on valid updates; assert that rewriting `createdAt` is denied |
| `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md` | This report |

Unchanged by this retest:

- `firestore.rules`
- `src/lib/firebase.js`
- `src/lib/userAuth.js`
- `.env.local`
- `firebase.json`
- `.firebaserc`
- `scripts/test-student-data-rules.mjs`

`firestore.rules` and `src/lib/firebase.js` still have earlier uncommitted Student Experience / auth-fix work in the working tree. This retest did not edit those files.

---

## 4. Script correction

The verification script now:

1. Deletes the owner's existing QA document if it is present, using owner delete permission.
2. Creates the document with create timestamps.
3. Reads it as the owner.
4. Performs a valid update that keeps the original `createdAt` and sets a new `updatedAt`.
5. Restores the original QA field values with another valid update.
6. Asserts that rewriting `createdAt` is denied.
7. Repeats the existing Student B, admin, and guest isolation checks.

This keeps the test repeatable without relaxing `unchanged(..., 'createdAt')`.

---

## 5. Tests executed

Emulators used:

- Auth: `127.0.0.1:9099`
- Firestore: `127.0.0.1:8080`
- Project: `demo-jntuh-notes`
- Rules file loaded by the running emulator: working-tree `firestore.rules`

Identities:

| Role | Email | UID |
| --- | --- | --- |
| Student A | `student-a@demo-jntuh-notes.test` | `lzRlHAahYVLLalP5X0xh4LoHZ0LX` |
| Student B | `student-b@demo-jntuh-notes.test` | `NWHyLnKgo7okrqpJ1fbEPJuWEsUQ` |
| Admin | `student-admin@demo-jntuh-notes.test` | `SxDC3tuAYXVwYcZ7wZ6GDaKS0mnk` |

### 5.1 Corrected authenticated suite

Command:

```powershell
node scripts/verify-student-emulator-qa.mjs
```

First post-fix run: **31/31 PASS**

Immediate repeat run: **31/31 PASS**

| Assertion | Result |
| --- | --- |
| Student A can create own bookmarks | PASS |
| Student A can read own bookmarks | PASS |
| Student A can update own bookmarks | PASS |
| Student A cannot rewrite own bookmarks createdAt | PASS |
| Student B cannot read Student A bookmarks | PASS |
| Student B cannot write Student A bookmarks | PASS |
| Admin cannot read Student A bookmarks | PASS |
| Guest cannot read Student A bookmarks | PASS |
| Guest cannot write Student A bookmarks | PASS |
| Student A can create own notes | PASS |
| Student A can read own notes | PASS |
| Student A can update own notes | PASS |
| Student A cannot rewrite own notes createdAt | PASS |
| Student B cannot read Student A notes | PASS |
| Student B cannot write Student A notes | PASS |
| Admin cannot read Student A notes | PASS |
| Guest cannot read Student A notes | PASS |
| Guest cannot write Student A notes | PASS |
| Student A can create own exams | PASS |
| Student A can read own exams | PASS |
| Student A can update own exams | PASS |
| Student A cannot rewrite own exams createdAt | PASS |
| Student B cannot read Student A exams | PASS |
| Student B cannot write Student A exams | PASS |
| Admin cannot read Student A exams | PASS |
| Guest cannot read Student A exams | PASS |
| Guest cannot write Student A exams | PASS |
| Student B can create own bookmark | PASS |
| Student B can update own bookmark | PASS |
| Student B cannot rewrite own bookmark createdAt | PASS |
| Student A cannot read Student B bookmark | PASS |

The emulator printed `PERMISSION_DENIED` for the denied assertions. Those denials are expected and were recorded as PASS.

### 5.2 Complete rules suite

Command:

```powershell
node scripts/test-student-data-rules.mjs
```

Result: **90/90 PASS**

This suite clears the Firestore emulator, then uses mock student/admin/guest tokens. It covers create, isolation, list, note update, bookmark delete/recreate, validation rejects, and admin/public collection boundaries.

Because that suite clears emulator data, the authenticated verification script was run again afterward.

### 5.3 Post-suite authenticated restore run

Command:

```powershell
node scripts/verify-student-emulator-qa.mjs
```

Result: **31/31 PASS**

This restored the real Auth-UID fixtures used by local Student Experience QA.

---

## 6. Required behaviors

| Requirement | Result |
| --- | --- |
| Student A can create own permitted records | PASS |
| Student A can update own permitted records | PASS |
| Student B cannot access Student A's private records | PASS |
| Admin cannot read Student A's private notes or exams | PASS |
| Guests cannot access protected student records | PASS |
| Existing documents cannot have `createdAt` rewritten | PASS |
| Valid updates succeed when permitted by the rules | PASS |
| Owner-only access preserved | PASS |
| Student A vs Student B isolation preserved | PASS |
| Admin restrictions on private student data preserved | PASS |

---

## 7. Remaining blockers

1. The rules suite `scripts/test-student-data-rules.mjs` clears the Firestore emulator. After that suite, re-run `node scripts/verify-student-emulator-qa.mjs` if local UI QA still needs the seeded Student A note and exam.
2. Google sign-in through the Auth emulator remains unsupported. That limitation is unchanged and is outside this script fix.
3. Local authenticated QA still requires Vite `--mode e2e` on port `5175`.

No remaining failure was observed in the executed security suites after the verification script was corrected.
