# Student Experience 2.0 — Final Firestore Production Rules Security Review

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only review. `firestore.rules`, application code, git state, and production data were not modified. No rules were deployed.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Intended Firebase project:** `jntuh-notes-6ef74`

This review compared committed HEAD `firestore.rules` with the working-tree file. It also inspected the Student Experience rules tests and earlier emulator reports. This review did **not** re-run those tests. The known 31/31 and 90/90 results are cited from `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`. The live published production ruleset was not re-read.

---

## 1. Executive verdict

The working-tree Student Experience matches are owner-scoped. On the text of the rules:

- only the authenticated owner UID in the path can read or write that student's private subcollections
- Student A cannot access Student B's records
- an `admin` claim does not open another student's private records
- guests cannot access private student data
- existing `analyticsEvents`, `analyticsDaily`, `channels`, `settings/public`, and parent `users/{uid}` contracts are unchanged in substance
- no wildcard rule grants broader access

Those student-collection properties are necessary, and they are not sufficient for a production publish.

**Final recommendation: DO NOT APPROVE**

Production deployment of the working-tree file is not approved in this review because:

1. The live published ruleset on `jntuh-notes-6ef74` was not re-read.
2. Current `main` `firestore.rules`, both HEAD and working tree, contain no `alerts/{alertId}` match. Commit `17b1b2f` removed 149 lines from `firestore.rules`, including the earlier alerts contract. Other branches and `collector/tests/rules/firestore.rules.test.mjs` still expect public reads of published alerts.
3. If the live project currently allows published-alert reads, publishing this working-tree file would remove those permissions.
4. This review did not re-execute the emulator suites.
5. Residual validation and test-coverage gaps remain.

The student isolation design can be reconsidered for approval only after the live ruleset is confirmed and any live collections missing from this file are reconciled.

---

## 2. Full rules comparison

### 2.1 Comparison basis

| Source | Role |
| --- | --- |
| `git show HEAD:firestore.rules` | Last committed `main` contract |
| Working-tree `firestore.rules` | Proposed Student Experience rules |
| Live Firebase console ruleset | Not re-read in this review |

Diff of working tree against HEAD: **302 insertions, 4 deletions**.

### 2.2 Removed rules

No `allow` rule was removed.

The only deletions are comment and helper substitutions:

- Parent-profile comment text was rewritten.
- `allow read: if isSignedIn() && request.auth.uid == uid;` was replaced by the equivalent `allow read: if isOwner(uid);`.

### 2.3 Modified rules

| Location | HEAD | Working tree | Security effect |
| --- | --- | --- | --- |
| `users/{uid}` read | `isSignedIn() && request.auth.uid == uid` | `isOwner(uid)` | Equivalent. Owner-only profile read is preserved. |
| `users/{uid}` write | `isAdmin()` | `isAdmin()` | Unchanged. Students still cannot write parent profiles. |

### 2.4 Added helpers

| Helper | Purpose |
| --- | --- |
| `isOwner(uid)` | Signed-in user whose `request.auth.uid` equals the path UID |
| `isNonEmptyString(v, maxLen)` | Non-empty bounded string |
| `isResourceId(v)` | Drive-style id, 20–64 chars, `[A-Za-z0-9_-]` |
| `isSafeDocId(v)` | Document id, 8–128 chars, `[A-Za-z0-9_-]` |
| `optionalString` | Optional bounded string |
| `optionalResourceId` | Optional resource id, also allows `''` |
| `optionalYearId` | Optional year `1`–`4` or `null` |
| `isCreateTimestamp` | Field is a timestamp equal to `request.time` |
| `unchanged` | Update keeps an existing field value |

HEAD helpers `isSignedIn`, `isAdmin`, and `isString` remain.

### 2.5 Added collection matches

All added matches are nested under `users/{uid}`:

- `preferences/{prefId}`
- `bookmarks/{bookmarkId}`
- `notes/{noteId}`
- `exams/{examId}`
- `progress/{progressId}`
- `practiceSessions/{sessionId}`
- `activity/{activityId}`

### 2.6 Unchanged existing matches

These HEAD matches are byte-for-byte unchanged in the working tree:

- `analyticsEvents/{eventId}`
- `analyticsDaily/{date}`
- `channels/{channelId}`
- `settings/public`

The closing default-deny comment remains. There is still no `match /{document=**}` and no recursive wildcard.

### 2.7 Collections absent from both HEAD and the working tree

Neither file contains:

- `alerts/{alertId}`
- `ingestItems/{itemId}`
- `ingestRuns/{runId}`
- `ingestSourceHealth/{sourceId}`

Absence means default deny. That is the current `main` repository contract. It is not proof of the live published contract.

---

## 3. Collection-by-collection security review

Shared isolation model for every student subcollection:

- Access requires `isOwner(uid)`, which requires a signed-in user whose UID equals the path UID.
- `isAdmin()` is not used in any student subcollection rule.
- Guests fail `isOwner(uid)` because `request.auth` is null.
- Student B fails `isOwner(uid)` on Student A's path because the UIDs differ.
- Parent `users/{uid}` rules do not grant subcollection access. In Firestore, subcollection access is decided by the nested match.

### 3.1 Parent `users/{uid}`

| Operation | Rule | Assessment |
| --- | --- | --- |
| Read | Owner only | Student B and guests cannot read Student A's profile. An admin who is not that UID also cannot read it. This matches HEAD. |
| Write | Admin only | Students cannot create or update their own profile document. This matches HEAD. |
| List `/users` | No list grant beyond per-document owner read | A student cannot list other profiles. |

`src/lib/userProfile.js` still attempts best-effort profile writes. Those writes remain denied for ordinary students, as on HEAD. `docs/AUTH.md` still shows an older student-writable profile example. That documentation does not match either HEAD or the working-tree rules. Operators should follow the rules file, not that snippet.

Subcollections can exist without a parent profile document. That does not open another user's path.

### 3.2 `users/{uid}/preferences`

| Check | Finding |
| --- | --- |
| Owner access | Read, create, update, and delete require `isOwner(uid)` and `prefId == 'academic'` |
| Other preference ids | Denied |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt` and `updatedAt` must equal `request.time` |
| Immutable `createdAt` | Update requires `createdAt` unchanged |
| Update timestamp | `updatedAt` must equal `request.time` |
| Field validation | Only `yearId`, `semester`, `createdAt`, `updatedAt`. Year `1`–`4` or `null`. Semester `1`, `2`, or `null`. Extra fields rejected by `keys().hasOnly(...)`. |
| Delete | Owner may delete only `academic` |
| List/query | Owner list succeeds only for readable `academic` documents. Other preference ids are unreadable. |

The client writes `users/{uid}/preferences/academic` and preserves `createdAt` on later saves.

### 3.3 `users/{uid}/bookmarks`

| Check | Finding |
| --- | --- |
| Owner access | Read and delete require only `isOwner(uid)`. Create and update also require field validation. |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt` and `updatedAt` must equal `request.time` |
| Immutable `createdAt` | Update requires `createdAt` and `fileId` unchanged |
| Field validation | Document id must equal `fileId`. `fileId` must be a resource id. Title required, max 300. Optional catalog fields are bounded. Extra fields such as `downloadUrl` are rejected. |
| Delete | Owner only |
| List/query | Owner may list own bookmarks. Read does not re-check id shape, which is required for list queries. |

The client uses `fileId` as the document id and does not rewrite an existing bookmark on a second save.

### 3.4 `users/{uid}/notes`

| Check | Finding |
| --- | --- |
| Owner access | Read and delete require `isOwner(uid)`. Create and update also require `isSafeDocId(noteId)` and note validation. |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt` and `updatedAt` must equal `request.time` |
| Immutable `createdAt` | Update requires `createdAt` unchanged |
| Field validation | `kind` is `note` or `page-ref`. Title max 200, body max 4000. Page refs require `fileId` and page `1`–`5000`. Extra fields rejected. |
| Delete | Owner only. Delete does not require `isSafeDocId`. An owner could delete a non-conforming id if one existed. Creates cannot introduce such ids. |
| List/query | Owner list is allowed. The rules comment states that list queries cannot prove per-document id shape, so reads rely on path ownership. |

Integrity note: `title` and `body` use `isString`, so empty strings are allowed. That is a validation looseness, not a cross-user access hole.

### 3.5 `users/{uid}/exams`

| Check | Finding |
| --- | --- |
| Owner access | Read and delete require `isOwner(uid)`. Create and update also require `isSafeDocId(examId)` and exam validation. |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt` and `updatedAt` must equal `request.time` |
| Immutable `createdAt` | Update requires `createdAt` unchanged. `startsAt` is not immutable. |
| Field validation | Non-empty title and subject. `examDate` `YYYY-MM-DD`. `examTime` `HH:mm`. `timeZone` must be `Asia/Kolkata`. `startsAt` must be a timestamp. Extra fields rejected. |
| Delete | Owner only |
| List/query | Owner may list own exams |

Integrity notes:

- `examDate` and `examTime` regexes accept impossible values such as `2026-99-99` or `99:99`.
- `startsAt` is not checked against `examDate` / `examTime`.
- These are owner-data integrity gaps, not isolation failures.

### 3.6 `users/{uid}/progress`

| Check | Finding |
| --- | --- |
| Owner access | Read and delete require `isOwner(uid)`. Create and update require progress validation. |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt` and `updatedAt` must equal `request.time` |
| Immutable `createdAt` | Update requires `createdAt` and `fileId` unchanged |
| Field validation | Document id must equal `fileId`. Status is `opened` or `done`. Extra fields rejected. |
| Delete | Owner only |
| List/query | Owner may list own progress. The 90-test rules suite creates and reads progress, but does not list it. |

The client preserves `createdAt` when updating an existing progress document through `setDoc`.

### 3.7 `users/{uid}/practiceSessions`

| Check | Finding |
| --- | --- |
| Owner access | Read and delete require `isOwner(uid)`. Create and update also require `isSafeDocId(sessionId)` and session validation. |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt` and `updatedAt` must equal `request.time`. `startedAt` may be any timestamp. |
| Immutable fields | Update keeps `createdAt`, `fileId`, `mode`, and `startedAt` unchanged |
| Status lock | A session that is no longer `in-progress` cannot change `status` |
| Field validation | `mode` must be `pdf`. Answers and other extra fields are rejected. Duration and self-score bounds are present. |
| Delete | Owner only |
| List/query | Owner may list own sessions |

Residual validation gaps, already recorded in the earlier release-readiness audit:

- Create does not require `status == 'in-progress'`.
- Create does not require `plannedDurationSec`.
- `selfScore` and `selfScoreMax` may be any number from 0 to 1000, including values the official client currently writes as `null`.

These gaps let an owner write a looser session document under their own UID. They do not let Student B read or write Student A's sessions.

The official client creates sessions as `in-progress` and finishes them through `updateDoc`, which matches the stricter client path.

### 3.8 `users/{uid}/activity`

| Check | Finding |
| --- | --- |
| Owner access | Read and delete require `isOwner(uid)`. Create and update require activity validation. |
| Student A vs Student B | Denied by path ownership |
| Admin bypass | None |
| Guest access | Denied |
| Create timestamps | `createdAt`, `updatedAt`, and `viewedAt` must equal `request.time` |
| Immutable `createdAt` | Update requires `createdAt` and `fileId` unchanged |
| Update timestamps | `updatedAt` and `viewedAt` must equal `request.time` on every update |
| Field validation | Document id must equal `fileId`. Action is `view`, `open`, or `download`. Extra fields rejected. |
| Delete | Owner only |
| List/query | Owner may list own activity. The 90-test rules suite creates and reads activity, but does not list it. |

The client writes `viewedAt: serverTimestamp()` on create and update, which matches the rule.

### 3.9 Cross-cutting checks

| Requirement | Finding |
| --- | --- |
| Only the authenticated owner can access private data | Yes, on the working-tree text |
| Student A cannot access Student B's records | Yes, path UID must equal `request.auth.uid` |
| Admin claims do not grant access to another student's private records | Yes, student matches do not call `isAdmin()` |
| Guests cannot access private student data | Yes |
| Create timestamp validation | Present on every student collection |
| Update timestamp validation | `updatedAt` must equal `request.time` |
| Immutable `createdAt` | Present on every student collection update |
| Unexpected-field rejection | Present through `keys().hasOnly(...)` |
| Delete permissions | Owner only. Admin cannot delete another student's private records through these rules. |
| List/query access | Owner collection lists are allowed by owner `read` rules. Cross-user lists are denied. |
| Parent document permissions | Owner read, admin write, unchanged from HEAD |
| Wildcard broadening | No wildcard match exists |
| Collection-group queries | No `collectionGroup` rule exists. A `collectionGroup('notes')` query would be default-denied. Student client code uses path collections under `users/{uid}`, not collection-group queries. |

---

## 4. Test coverage and gaps

### 4.1 Evidence reviewed, not re-executed

This review inspected:

- `scripts/test-student-data-rules.mjs`
- `scripts/verify-student-emulator-qa.mjs`
- `STUDENT_EXPERIENCE_2_EMULATOR_SECURITY_RETEST_REPORT.md`
- `STUDENT_EXPERIENCE_2_AUTHENTICATED_QA_REPORT.md`

Recorded earlier results, not re-run here:

| Suite | Recorded result | Source |
| --- | --- | --- |
| Authenticated emulator suite | **31/31 PASS** | Emulator security retest report |
| Immediate authenticated repeat | **31/31 PASS** | Emulator security retest report |
| Firestore rules suite | **90/90 PASS** | Emulator security retest report |
| Authenticated restore run after the rules suite | **31/31 PASS** | Emulator security retest report |

This review did not execute those commands. Those PASS results remain emulator evidence from the earlier retest. They are not production evidence.

### 4.2 What the 90-test rules suite covers

From the current script:

- Student A create and read of own bookmarks, notes, exams, progress, practice sessions, activity, and academic preferences
- Student B cannot read or write Student A records in those seven collections
- Unauthenticated users cannot read or write those records
- Admin cannot read Student A records in those seven collections
- Owner lists of notes, exams, practice sessions, and bookmarks
- Student B / guest list denials for notes, exams, practice sessions, and bookmarks
- Student A note update
- Student B cannot update Student A note
- Owner bookmark delete and recreate
- Student B cannot delete Student A bookmark
- Selected validation rejects: extra bookmark URL field, note page 0, note body length, exam timezone/subject/time/venue, invalid preference year, practice answers, invalid self-assessment
- Completed practice session cannot reopen
- Student cannot write channels, settings, analyticsDaily, own profile, or Student B profile
- Admin can still read settings, update channels, and write a student profile
- Anonymous visitor can still read an active channel
- Student A can still read own profile
- Student B cannot read Student A profile

### 4.3 What the 31-test authenticated suite covers

- Real Auth-emulator sign-in for Student A, Student B, and admin
- Student A create, read, and valid update of own bookmarks, notes, and exams
- Denial of `createdAt` rewrites on those three collections
- Student B isolation
- Admin read denial
- Guest read/write denial
- Student B own bookmark create/update
- Student A cannot read Student B bookmark

### 4.4 Security scenarios not covered by these tests

This review did not invent results for the gaps below. They are untested in the recorded suites.

**Isolation and privilege**

- Admin write or delete against another student's subcollections
- Admin list of another student's subcollections
- Student A list of Student B progress, activity, or preferences
- Guest list of Student A progress, activity, or preferences
- Collection-group queries
- Access to an unexpected nested path such as `users/{uid}/secrets/{id}`
- Listing `/users`

**Timestamp and mutation coverage**

- `createdAt` rewrite denial for progress, practice sessions, activity, and preferences
- Valid owner update of progress, practice sessions, activity, and preferences in the 90-test suite
- Owner delete of notes, exams, progress, practice sessions, activity, and preferences
- Bookmark update in the 90-test suite
- Exam / practice / activity / progress update field immutability, except the practice reopen check

**Validation coverage**

- Extra fields on notes, exams, progress, activity, and preferences
- Bookmark id / `fileId` mismatch
- Unsafe note, exam, or session ids
- Practice create with `status == 'completed'`
- Practice create without `plannedDurationSec`
- Impossible exam calendar values
- Empty note title
- `yearId` sent as a string instead of an int

**Existing-functionality coverage in the Student Experience suites**

- Anonymous `analyticsEvents` create still allowed
- Inactive channel remains hidden from anonymous readers
- `analyticsEvents` still admin-read-only
- `alerts` public read / draft deny
- Staging ingest collections remain denied in the production ruleset

The collector file `collector/tests/rules/firestore.rules.test.mjs` still expects published alerts to be publicly readable. Current `main` `firestore.rules` would fail that expectation. This review did not run that collector suite.

---

## 5. Existing functionality compatibility

### 5.1 Preserved by the working-tree diff against HEAD

| Area | Assessment |
| --- | --- |
| Public resource browsing | Catalog pages do not depend on the new student subcollections. No existing public Firestore read was removed relative to HEAD. |
| PDF access flows | PDF bytes are Google Drive documents, not Firestore student records. HEAD analytics `pdf_click` create rules are unchanged. |
| Admin analytics | `analyticsEvents` and `analyticsDaily` rules are unchanged. |
| Channels | Public active-channel read and admin management are unchanged. |
| Public settings | `settings/public` remains world-readable and admin-writable. |
| Existing user profiles | Parent read/write contract is unchanged in substance. |
| Staging ingest collections | Still absent from production `firestore.rules`, so still default-denied. |

### 5.2 Compatibility risk: `alerts`

This is the main existing-functionality uncertainty.

Facts established in this review:

- HEAD `firestore.rules` on current `main` has no `alerts` match.
- Working-tree `firestore.rules` also has no `alerts` match.
- `git show 23d2cad:firestore.rules` still contains `validAlert` and `match /alerts/{alertId}`.
- Commit `17b1b2f` (`Update site, admin, and deployment configuration`) changed `firestore.rules` by **9 insertions and 149 deletions**. The resulting `main` file has no alerts match.
- `origin/feat/homepage-latest-alerts` and `origin/feat/automatic-alert-collection` still contain alerts rules.
- `src/lib/alerts.js` documents public reads of published alerts and says those reads are enforced in `firestore.rules`.
- Current `main` `src/App.jsx` does not register Alert Radar routes. A production `/alerts` fetch returned HTTP 404. That is frontend evidence only. It does not reveal the live Firestore ruleset.
- The live published ruleset was not re-read.

If live production rules currently match `main` HEAD, publishing the working-tree file would not newly remove alerts permissions, because HEAD already default-denies `alerts`.

If live production rules still contain the earlier alerts contract, publishing this working-tree file would remove public published-alert reads and admin alert writes.

This review cannot choose between those two live possibilities without reading the published ruleset.

### 5.3 Documentation drift

`docs/AUTH.md` still describes student-writable profile rules that are not present in HEAD or the working tree. Publishing the working-tree file would not implement that documented profile-write model. Parent profile writes would remain admin-only.

---

## 6. Production deployment target

| Check | Result |
| --- | --- |
| Intended project | `jntuh-notes-6ef74` |
| `.firebaserc` production alias | `jntuh-notes-6ef74` |
| Active Firebase CLI project from `firebase use` | `jntuh-notes-6ef74` |
| Production rules file in `firebase.json` | `firestore.rules` |
| Emulator rules file in `firebase.e2e.json` | `firestore.rules` |
| Staging config | `firebase.staging.json` points at `firestore.staging.rules` |
| Working-tree production rules reference staging file | None |
| `package.json` `deploy:rules` | `firebase deploy --only firestore:rules,firestore:indexes` |
| `--project` flag on `deploy:rules` | Absent |

Deployment commands that would publish the approved rules, **none of which were executed**:

```powershell
firebase use jntuh-notes-6ef74
npm run deploy:rules
```

or, more explicitly:

```powershell
firebase deploy --only firestore:rules --project jntuh-notes-6ef74
```

`docs/AUTH.md` also documents:

```powershell
firebase deploy --only firestore:rules --project jntuh-notes-6ef74
```

Do **not** use:

```powershell
firebase deploy --config firebase.staging.json --only firestore:rules
```

That path publishes `firestore.staging.rules` and is the collector staging project path, not the student production path.

Because `npm run deploy:rules` has no `--project` flag, an approved future publish must first confirm `firebase use` is `jntuh-notes-6ef74`. The safer explicit command is the `--project jntuh-notes-6ef74` form.

`firestore.indexes.json` is empty. This review did not deploy indexes.

---

## 7. Remaining security risks

| Risk | Severity | Notes |
| --- | --- | --- |
| Live published ruleset unread | High | Cannot confirm that production currently matches HEAD, or that publishing this file would preserve every live collection permission. |
| `alerts` missing from current `main` rules | High | If live rules still allow published alerts, deploying this file would remove that access. |
| Collector alerts tests disagree with current `main` rules | High | `collector/tests/rules/firestore.rules.test.mjs` expects public published-alert reads that current `main` rules do not grant. |
| This review did not re-run emulator suites | Medium | Isolation evidence is from the earlier recorded 31/31 and 90/90 runs. |
| Admin write/delete against student subcollections untested | Medium | Rules text denies it. The recorded suites test admin read denial, not admin write/delete denial. |
| `createdAt` immutability untested for progress, practice, activity, and preferences | Medium | Rules text requires it. The 31-test suite covers bookmarks, notes, and exams only. |
| Practice create validation gaps | Low | Owner-only integrity issue. Not a cross-user isolation failure. |
| Exam date/time format checks are syntactic only | Low | Owner-only integrity issue. |
| Empty note title/body allowed | Low | Owner-only integrity issue. |
| `docs/AUTH.md` profile-rules snippet is stale | Medium | Operators could publish the wrong mental model. The working-tree file itself keeps admin-only profile writes. |
| `deploy:rules` has no `--project` flag | Medium | A wrong active CLI project would publish to the wrong target. |
| Frontend deploy before rules publish | High | Student pages would load, then student reads and writes would fail until rules are published. This is a release-order risk, not a rules-text isolation hole. |

Uncertainties reported explicitly:

1. Live production rules content is unknown in this review.
2. Whether production Firestore currently contains `alerts` documents is unknown.
3. Whether any live student subcollection documents already exist is unknown. HEAD rules deny those paths, so ordinary clients could not have created them through the current `main` contract. Admin SDK writes would bypass rules.
4. The 31/31 and 90/90 results were not reproduced in this review.

---

## 8. Final recommendation

### **DO NOT APPROVE**

Do not publish the working-tree `firestore.rules` to `jntuh-notes-6ef74` on the basis of this review.

The proposed Student Experience matches are owner-scoped and do not weaken the HEAD analytics, channels, settings, or parent-profile contracts. That is not enough for production approval while the live ruleset is unread and current `main` rules omit the earlier `alerts` contract.

Approval can be reconsidered only after all of the following:

1. Read the live published ruleset for `jntuh-notes-6ef74`.
2. Confirm whether live rules currently include `alerts` or any other collection missing from the working-tree file.
3. If live rules contain permissions absent from this file, reconcile those permissions before any publish. Do not overwrite a broader live ruleset with this narrower `main` file.
4. Re-run the Student Experience emulator suites on the exact file proposed for publish.
5. Confirm the deploy target with `--project jntuh-notes-6ef74`.
6. Publish rules only after explicit approval, and before signed-in students are expected to use the new pages.

This review did not modify `firestore.rules`, change application code, stage, commit, push, deploy, or alter production data.
