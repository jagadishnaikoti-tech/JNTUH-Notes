# Student Experience 2.0 — Final Firestore Rules Candidate

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Candidate preparation and local validation only. Nothing was deployed, committed, or pushed. Production data and Firebase settings were not changed. Working-tree `firestore.rules` was not replaced.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Intended Firebase project:** `jntuh-notes-6ef74`  
**Candidate rules file:** `firestore.rules.candidate`  
**Configured production deploy path:** `firestore.rules` via `firebase.json`

This review prepared the exact production-intent rules text for final review. It did not adopt that text as repository `firestore.rules`, and it did not publish any ruleset.

Reference: `STUDENT_EXPERIENCE_2_PRODUCTION_RULES_RECONCILIATION_REPORT.md`

---

## 1. Candidate identity

Appendix A was extracted from the reconciliation report and written to `firestore.rules.candidate`. The extracted text and the candidate file are identical.

| File | SHA-256 | Lines | Line endings |
| --- | --- | --- | --- |
| Reconciliation Appendix A | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | 555 | LF |
| `firestore.rules.candidate` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | 555 | LF |
| Reported Appendix A hash | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | — | — |
| Live production rules | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` | 254 | LF |
| Working-tree `firestore.rules` | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` | 411 | CRLF |

The candidate hash matches the reported Appendix A hash. After the test runs, the candidate hash remained `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

Working-tree `firestore.rules` remains the pre-existing Student Experience file. Its hash is unchanged. It contains no `alerts` match.

---

## 2. Live production rules re-read

The live ruleset was retrieved read-only through the Firebase Rules API used by firebase-tools. The currently selected CLI project is `jntuh-notes-6ef74`. Project selection was not changed.

| Field | Value |
| --- | --- |
| Retrieval time | `2026-12-19T08:27:41.937Z` |
| Account | `jagadishnaikoti@gmail.com` |
| Project | `jntuh-notes-6ef74` |
| Release | `projects/jntuh-notes-6ef74/releases/cloud.firestore` |
| Ruleset | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` |
| Release createTime | `2026-10-11T18:11:35.382667Z` |
| Release updateTime | `2026-10-17T10:20:55.267226Z` |
| Live SHA-256 | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |
| Content length | 11416 characters |

The live ruleset identifier and content hash match the reconciliation evidence. Live production still contains `match /alerts/{alertId}`.

---

## 3. Live contract preservation

The candidate starts from the live production ruleset and adds owner-only Student Experience matches. Every live `allow` line is present in the candidate. Every live helper and validator function is unchanged:

- `isSignedIn`
- `isAdmin`
- `isString`
- `validEvent`
- `validChannel`
- `validAlert`
- `reviewUpdateFields`
- `validPromotion`
- `validReviewUpdate`
- `validProfileCreate`
- `validProfileUpdate`

Preserved live collections:

| Collection | Live contract preserved in candidate |
| --- | --- |
| `analyticsEvents/{eventId}` | validated anonymous create; admin read; update/delete denied |
| `analyticsDaily/{date}` | admin read; client write denied |
| `channels/{channelId}` | admin or active-channel read; admin create/update; delete denied |
| `alerts/{alertId}` | published public read; admin `validAlert` create/update; delete denied |
| `ingestItems/{itemId}` | admin read; client create denied; admin review-only update; delete denied |
| `ingestRuns/{runId}` | admin read; client write denied |
| `ingestSourceHealth/{sourceId}` | admin read; client write denied |
| `settings/public` | world read; admin write |
| `users/{uid}` | owner or admin read; owner create/update with the live whitelist; delete denied; admin write |

Live alerts writes remain the live `validAlert` contract. An administrator may create a published alert that already carries verification metadata. This candidate does not adopt the later `23d2cad` transition rules.

Live ingest matches remain present. This candidate does not drop those live permissions.

The candidate adds these functions only: `isOwner`, `isNonEmptyString`, `isResourceId`, `isSafeDocId`, `optionalString`, `optionalResourceId`, `optionalYearId`, `isCreateTimestamp`, `unchanged`, `validAcademicPreferences`, `validBookmark`, `validNote`, `validExam`, `validProgress`, `validPracticeSession`, `validActivity`.

The 22 new `allow` lines are all Student Experience subcollection rules. Each one is keyed by `isOwner(uid)`.

---

## 4. Student Experience owner-only collections

All seven Student Experience subcollections are present under `users/{uid}` and are owner-only. Admin claims do not open those paths. Guests cannot read or write them.

| Subcollection | Allow lines | Owner-only | Admin grant |
| --- | --- | --- | --- |
| `preferences/{prefId}` | 4 | Yes | No |
| `bookmarks/{bookmarkId}` | 3 | Yes | No |
| `notes/{noteId}` | 3 | Yes | No |
| `exams/{examId}` | 3 | Yes | No |
| `progress/{progressId}` | 3 | Yes | No |
| `practiceSessions/{sessionId}` | 3 | Yes | No |
| `activity/{activityId}` | 3 | Yes | No |

The candidate has no recursive `{document=**}` match. Unmatched paths remain default-denied.

Parent profile access stays on the live contract: a student may create and update only their own profile, extra fields such as `admin` are rejected, and delete remains denied.

---

## 5. Test alignment

Two repository mismatches were reviewed and aligned to the live-preserving candidate. The candidate rules text was not weakened.

### 5.1 Student profile owner-write expectation

The previous Student Experience suite expected a student to be denied when writing `users/{uid}`. Live production and the candidate allow an owner to create and update that profile.

`scripts/test-student-data-rules.mjs` now expects:

- Student A can create their own profile
- Student A can update their own display name
- Student A cannot write an `admin` field
- Student A cannot delete their own profile
- Student A cannot write Student B's profile

Those assertions keep the live whitelist and the cross-student denial.

### 5.2 Collector alerts and ingest contract

Later collector tests expected ingest collections to be absent from production and expected the later `23d2cad` alerts workflow. Live production still grants the ingest matches and the live `validAlert` writes.

The collector suites that load production rules now accept `FIRESTORE_RULES_FILE` and default to `firestore.rules`. Against the candidate they assert the live contract:

- guests and students cannot read ingest documents
- an administrator can read ingest documents
- client create of ingest items is denied
- administrator review updates are allowed
- identity-field rewrites and deletes are denied
- published alerts remain publicly readable
- an administrator may create a published alert that already carries verification metadata
- unverified publish and alert delete remain denied

This alignment records the live production permissions. It does not add new production permissions.

---

## 6. Test evidence against the exact candidate

Tests ran only against a local Firestore emulator. Production was not used.

| Item | Value |
| --- | --- |
| Candidate loaded | `firestore.rules.candidate` |
| Candidate SHA-256 | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Emulator host | `127.0.0.1:8088` |
| Existing Student Experience emulator | left running on `127.0.0.1:8080` with working-tree `firestore.rules` |

The 8088 emulator was started with `--rules` pointing at `firestore.rules.candidate`. Before the dedicated and student suites, the candidate was also loaded into `demo-jntuh-notes` and `demo-jntuh-recon` on that emulator.

### 6.1 Suites executed against the candidate

| Suite | Result |
| --- | --- |
| Dedicated reconciliation suite | **121/121 passed** |
| `scripts/test-student-data-rules.mjs` | **93/93 passed** |
| `collector/tests/rules/firestore.rules.test.mjs` | **12/12 passed** |
| `collector/tests/rules/staging.rules.test.mjs` | **36/36 passed** |
| `collector/tests/safety.test.mjs` | **20/21 passed** |

The dedicated suite covered Student A/B isolation, admin private-data denial, guest denial, all seven Student Experience collections, the live profile contract, live alerts, analytics, channels, settings, ingest, and default deny.

The aligned student suite passed the live profile assertions and the owner-only subcollection assertions, including admin denial on private student records.

The production collector rules suite passed the live ingest and live alerts assertions.

The staging rules suite passed with the candidate loaded as the public-project ruleset. Staging still denies the public `alerts` collection.

The safety suite passed the candidate `validAlert` checks, including `ALLOWED_ALERT_KEYS`, category ids, length limits, and the publication verification requirement. The single failure is unrelated to the candidate:

```
the Phase 1 collector scripts are still registered
AssertionError: The "string" argument must be of type string. Received type undefined
```

Root `package.json` currently has no `scripts.collector` or `scripts.test:collector`. That packaging assertion was not changed.

### 6.2 Suites that could not execute

These suites failed at module load, before any rules assertion ran:

| Suite | Result |
| --- | --- |
| `collector/tests/stagingDatabase.test.mjs` | Could not load |
| `collector/tests/rules/ingest.promotion.rules.test.mjs` | Could not load |
| `collector/tests/rules/ingest.e2e.rules.test.mjs` | Could not load |
| `collector/tests/rules/collector.staging.rules.test.mjs` | Could not load |

Exact load error:

```
SyntaxError: The requested module './firebase.js' does not provide an export named 'getStagingApp'
```

`src/lib/ingest.js` imports `getStagingApp` from `src/lib/firebase.js`. The current working-tree `src/lib/firebase.js` does not export that name. HEAD `src/lib/firebase.js` also does not export it. Application source was not modified for this candidate review.

Those four suites are therefore not claimed as passing evidence for the candidate.

No test result in this report is claimed unless it was executed in this candidate review.

---

## 7. Deployment-file confirmation

The intended production rules **content** is `firestore.rules.candidate`, SHA-256 `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

The configured deploy **path** is still `firestore.rules`:

| Config | Rules file |
| --- | --- |
| `firebase.json` | `firestore.rules` |
| `firebase.e2e.json` | `firestore.rules` |
| `firebase.staging.json` | `firestore.staging.rules` |
| `package.json` `deploy:rules` | `firebase deploy --only firestore:rules,firestore:indexes` |

No JSON, JavaScript, or workflow file currently references `firestore.rules.candidate`. That is intentional. This task forbade replacing working-tree `firestore.rules`.

A later publish must copy the reviewed candidate onto `firestore.rules` first. Publishing the current working-tree `firestore.rules` would remove live alerts, ingest, student profile writes, and admin profile reads, and would allow admin channel delete.

Publishing current `main` `firestore.rules` would cause the same live-permission loss, and Student Experience paths would remain denied.

Staging continues to deploy `firestore.staging.rules`. The candidate is the production-intent file only.

---

## 8. Remaining conditions for a later publish

These items remain open after candidate approval for final review:

1. Working-tree `firestore.rules` has not been replaced with the candidate.
2. `firebase.json` still deploys `firestore.rules`. A deploy run before that replacement would publish the working-tree file, not the candidate.
3. The live ruleset must be re-read immediately before any future publish.
4. A future publish must confirm `--project jntuh-notes-6ef74`. `deploy:rules` has no `--project` flag.
5. Live ingest retention versus the later staging design remains an explicit later decision. This candidate preserves the live ingest matches.
6. Live alerts writes remain the live `validAlert` contract, including administrator create of an already verified published alert.
7. Four collector suites could not execute because `getStagingApp` is missing from `src/lib/firebase.js`.
8. Frontend deploy before the reviewed rules would leave Student Experience pages failing until the owner subcollection rules exist.

This review did not read production `alerts` documents.

---

## 9. Final verdict

### **APPROVED FOR FINAL REVIEW**

`firestore.rules.candidate` is the exact Appendix A text. Its SHA-256 is `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`. The live production ruleset was re-read and is unchanged. The candidate preserves every live production permission and adds only owner-only Student Experience subcollections.

The dedicated suite passed **121/121**. The aligned student suite passed **93/93**. The production collector rules suite passed **12/12**. The staging rules suite passed **36/36**.

This verdict is approval of the candidate file for final human review. It is not production-deploy approval.

Do not publish the current working-tree `firestore.rules`. Do not publish current `main` `firestore.rules`. Do not deploy until a later explicit publish decision replaces `firestore.rules` with this reviewed candidate, re-reads the live ruleset, and confirms the production project.

This review did not deploy, commit, or push. It did not change production data or Firebase settings. It did not overwrite working-tree `firestore.rules`.
