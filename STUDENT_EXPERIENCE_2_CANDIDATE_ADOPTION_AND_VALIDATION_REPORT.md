# Student Experience 2.0 — Candidate Adoption and Validation

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Controlled local adoption and emulator validation only. Nothing was deployed, committed, or pushed. Production data, Firebase settings, and indexes were not changed. Application source and candidate contents were not edited.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Production project:** `jntuh-notes-6ef74`  
**Reviewed candidate:** `firestore.rules.candidate`  
**Required SHA-256:** `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`

This step followed `STUDENT_EXPERIENCE_2_FINAL_DEPLOYMENT_PREPARATION_AUDIT.md`. It copied the reviewed candidate onto the working deployment file and validated that file locally. It did not publish any ruleset.

---

## 1. Pre-checks

| Check | Result |
| --- | --- |
| `firestore.rules.candidate` exists | Yes |
| Candidate SHA-256 | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Pre-adoption `firestore.rules` SHA-256 | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` |
| `firebase.json` rules path | `firestore.rules` |
| `firebase use` | `jntuh-notes-6ef74` |
| Existing backups | Neither backup file existed before this step |

The pre-check hashes matched the preparation audit. No unexpected difference was found, so adoption continued.

---

## 2. Backups

### 2.1 Working-tree backup

Current `firestore.rules` was copied to `firestore.rules.working-tree.bak` before replacement.

| File | SHA-256 |
| --- | --- |
| Original working-tree `firestore.rules` | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` |
| `firestore.rules.working-tree.bak` | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` |

The backup hash matches the original working-tree file. This backup is the local pre-adoption Student Experience file. It is not the production rollback source.

### 2.2 Live production backup

The live ruleset was retrieved read-only through the Firebase Rules API for project `jntuh-notes-6ef74`. The exact retrieved content was saved as `firestore.rules.production-live-backup`.

| Field | Value |
| --- | --- |
| Retrieval time | `2026-12-19T08:35:18.674Z` |
| Account | `jagadishnaikoti@gmail.com` |
| Project | `jntuh-notes-6ef74` |
| Release | `projects/jntuh-notes-6ef74/releases/cloud.firestore` |
| Ruleset | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` |
| Release createTime | `2026-10-11T18:11:35.382667Z` |
| Release updateTime | `2026-10-17T10:20:55.267226Z` |
| Latest verified live hash | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |
| `firestore.rules.production-live-backup` SHA-256 | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |
| Live `alerts` match | Present |

The live backup hash matches the latest verified live hash. Neither backup was overwritten after it was written. After adoption, both backup hashes remained unchanged.

---

## 3. Candidate adoption

`firestore.rules.candidate` was copied onto `firestore.rules` with a byte copy. The contents were not edited or reformatted.

| File | SHA-256 | Bytes |
| --- | --- | --- |
| `firestore.rules.candidate` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | 24298 |
| Final `firestore.rules` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | 24298 |

The two files are byte-equal. Both hashes match the required SHA-256. After the emulator suites, both hashes were checked again and remained unchanged.

The adopted `firestore.rules` contains:

- `match /alerts/{alertId}`
- `match /ingestItems/{itemId}`
- `match /preferences/{prefId}`
- `match /bookmarks/{bookmarkId}`
- `match /notes/{noteId}`
- `match /exams/{examId}`
- `match /progress/{progressId}`
- `match /practiceSessions/{sessionId}`
- `match /activity/{activityId}`

`firebase.json` still references `firestore.rules`. A later approved publish would now read the adopted candidate content from that configured path.

---

## 4. Emulator configuration

A fresh local Firestore emulator was started for this validation. The existing `8080` emulator was left running and was not used as evidence.

| Item | Value |
| --- | --- |
| Emulator project | `demo-jntuh-notes` |
| Additional demo project used by the dedicated suite | `demo-jntuh-recon` |
| Firestore host/port | `127.0.0.1:8088` |
| Hub port | `4410` |
| Rules file loaded at emulator start | `C:/Users/vijay/Downloads/New folder/firestore.rules` |
| Rules loaded into emulator | Replaced `firestore.rules` |
| `singleProjectMode` | `false` |
| Existing unused emulator | `127.0.0.1:8080` |

The emulator start command loaded `--rules` from the replaced `firestore.rules` path. Before the dedicated and student suites, that same replaced file was also loaded into `demo-jntuh-notes` and `demo-jntuh-recon` on port `8088`.

Collector suites were pointed at the replaced file with:

```
FIRESTORE_EMULATOR_HOST=127.0.0.1:8088
FIRESTORE_RULES_FILE=C:\Users\vijay\Downloads\New folder\firestore.rules
```

---

## 5. Actual test results

These suites were executed in this adoption step against the replaced `firestore.rules`. Earlier candidate-review results were not reused as evidence.

| Suite | Result |
| --- | --- |
| Dedicated reconciliation suite | **121/121 passed** |
| `scripts/test-student-data-rules.mjs` | **93/93 passed** |
| `collector/tests/rules/firestore.rules.test.mjs` | **12/12 passed** |
| `collector/tests/rules/staging.rules.test.mjs` | **36/36 passed** |

The dedicated suite reported `EMULATOR=127.0.0.1:8088` and `PROJECT=demo-jntuh-recon`.

No required suite failed.

---

## 6. Failures and limitations

No failure occurred in the required adoption or validation steps.

Limitations that remain for a later deployment review:

1. This step did not re-read live production rules after local validation. A publish still requires an immediate pre-publish live re-read.
2. This step did not obtain deployment approval and did not deploy.
3. The existing `8080` emulator was not reloaded and was not used as evidence.
4. These collector suites were outside the required list for this step and were not re-run here:
   - `collector/tests/stagingDatabase.test.mjs`
   - `collector/tests/rules/ingest.promotion.rules.test.mjs`
   - `collector/tests/rules/ingest.e2e.rules.test.mjs`
   - `collector/tests/rules/collector.staging.rules.test.mjs`
   - `collector/tests/safety.test.mjs`
5. The earlier candidate review recorded that four of those collector suites could not load because `src/lib/ingest.js` imports `getStagingApp` and `src/lib/firebase.js` does not export it. Application source was not changed in this step.
6. Production rollback, if ever needed after a later publish, must use `firestore.rules.production-live-backup`, not `firestore.rules.working-tree.bak`.

---

## 7. Git status and modified files

Nothing was staged, committed, or pushed. `git add -A` was not used.

Files written or replaced by this adoption step:

| Path | Status | Role |
| --- | --- | --- |
| `firestore.rules` | Modified tracked | Working deployment file, now the reviewed candidate |
| `firestore.rules.working-tree.bak` | Untracked | Backup of the pre-adoption working-tree rules |
| `firestore.rules.production-live-backup` | Untracked | Backup of the live production rules |
| `firestore.rules.candidate` | Untracked, unchanged | Reviewed candidate source |
| `STUDENT_EXPERIENCE_2_CANDIDATE_ADOPTION_AND_VALIDATION_REPORT.md` | Untracked | This report |

`firestore.rules` was already modified in the working tree before this step. This step changed that working-tree file from hash `67C63B68...` to hash `6D443992...`.

Unrelated working-tree changes were preserved, including the already modified collector tests, application source, and untracked Student Experience files and reports.

`firebase-debug.log` was produced by the local emulator start. It is not a rules change.

---

## 8. Explicit non-deployment statement

Nothing was deployed.

No `firebase deploy` command was run.

Nothing was committed or pushed.

Production data and Firebase settings were not changed.

Firebase indexes were not modified.

Application source files were not changed.

Candidate contents were not changed.

---

## 9. Final verdict

### **READY FOR FINAL DEPLOYMENT REVIEW**

The reviewed candidate was adopted as `firestore.rules`. The candidate, adopted file, and required hash are identical: `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

The working-tree backup hash is `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265`. The production live backup hash is `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24`, from ruleset `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4`.

The required local suites passed against the replaced file on emulator `127.0.0.1:8088`: **121/121**, **93/93**, **12/12**, and **36/36**.

This verdict is readiness for a final human deployment review. It is not deployment approval. Do not publish until that later review re-reads the live ruleset, confirms `--project jntuh-notes-6ef74`, and gives explicit approval.
