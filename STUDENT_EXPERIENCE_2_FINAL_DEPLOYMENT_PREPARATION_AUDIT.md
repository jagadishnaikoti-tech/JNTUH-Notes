# Student Experience 2.0 — Final Deployment Preparation Audit

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only preparation audit. No repository file other than this report was written. `firestore.rules` was not replaced. No Firebase deployment command was run. Nothing was committed or pushed. Firebase settings, production data, and existing emulators were not changed.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Intended Firebase project:** `jntuh-notes-6ef74`  
**Reviewed candidate:** `firestore.rules.candidate`  
**Configured deploy file:** `firestore.rules`

This audit checks whether the reviewed candidate can be taken to an explicit human deployment approval. It does not authorize a publish.

Reference reports:

- `STUDENT_EXPERIENCE_2_PRODUCTION_RULES_RECONCILIATION_REPORT.md`
- `STUDENT_EXPERIENCE_2_FINAL_FIRESTORE_RULES_CANDIDATE_REPORT.md`

---

## 1. Candidate identity and hash verification

`firestore.rules.candidate` exists.

| File | SHA-256 | Bytes | Lines | `alerts` match |
| --- | --- | --- | --- | --- |
| Required candidate hash | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | — | — | — |
| `firestore.rules.candidate` | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | 24298 | 555 | Yes |
| Working-tree `firestore.rules` | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` | 17452 | 411 | No |
| Live production rules | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` | 11416 characters | 254 | Yes |

The candidate hash is unchanged and matches the required hash. Working-tree `firestore.rules` is a different file. It is the current Student Experience working copy, and it is not the reviewed production candidate.

No JSON, JavaScript, or workflow file in the repository references `firestore.rules.candidate`. Firebase will not publish that filename until its contents are copied onto `firestore.rules`.

---

## 2. Deployment configuration

### 2.1 Project

| Check | Result |
| --- | --- |
| `firebase --version` | `15.34.0` |
| `firebase use` | `jntuh-notes-6ef74` |
| `firebase projects:list` | `jntuh-notes-6ef74` (`Jntuh Notes`, current) and `jntuh-notes-staging` |
| `.firebaserc` production alias | `jntuh-notes-6ef74` |
| `.firebaserc` default alias named `default` | Absent |

The intended production project is `jntuh-notes-6ef74`. Staging is a separate project and is not the Student Experience production target.

`firebase projects:list` printed both projects, then the CLI process exited with a Windows assertion. The project list itself completed.

### 2.2 Rules files named by config

| Config | Rules file | Purpose |
| --- | --- | --- |
| `firebase.json` | `firestore.rules` | Production deploy config |
| `firebase.e2e.json` | `firestore.rules` | Local emulator config |
| `firebase.staging.json` | `firestore.staging.rules` | Staging project config |
| `package.json` `deploy:rules` | uses default `firebase.json` | Deploys `firestore:rules` **and** `firestore:indexes` |

`firebase.json` still points to `firestore.rules`. That is the correct configured filename for a later production publish. It is also the current risk: a deploy run now would publish working-tree `firestore.rules`, SHA-256 `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265`, not the candidate.

`firestore.indexes.json` currently contains empty `indexes` and `fieldOverrides` arrays. `firestore.staging.rules` SHA-256 is `3016DA37D44B9692A1891BE490169FE4FAD649A99C857436DCB0238DB7414C26`. `firestore.indexes.json` SHA-256 is `6742255415C36DAF631B52F233039190AF819205CC41FA58D07DD7D9E180C2B9`.

### 2.3 Existing local emulator state

This audit did not start or stop emulators.

| Port | State during this audit |
| --- | --- |
| `127.0.0.1:8080` | Listening |
| `127.0.0.1:4400` | Listening |
| `127.0.0.1:8088` | Not listening |

The existing `8080` emulator is the local Student Experience emulator. It is not production, and it is not evidence of the published ruleset.

---

## 3. Live production rules re-read

Firebase CLI 15.34.0 has no standalone pull-rules command. This audit re-read the live ruleset read-only through the Firebase Rules API used by firebase-tools.

| Field | Value |
| --- | --- |
| Retrieval time | `2026-12-19T08:33:14.811Z` |
| Account | `jagadishnaikoti@gmail.com` |
| Project | `jntuh-notes-6ef74` |
| Release | `projects/jntuh-notes-6ef74/releases/cloud.firestore` |
| Ruleset | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` |
| Release createTime | `2026-10-11T18:11:35.382667Z` |
| Release updateTime | `2026-10-17T10:20:55.267226Z` |
| Live SHA-256 | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |
| Live `alerts` match | Present |

The live ruleset identifier and content hash match the earlier reconciliation and candidate reviews. Production has not moved since those reviews.

This retrieval is current evidence. It is not the immediate pre-publish re-read. That later re-read must happen after replacement, after emulator verification, and immediately before any approved deploy.

### 3.1 How to verify the live ruleset immediately before publishing

1. Confirm `firebase use` prints `jntuh-notes-6ef74`.
2. Retrieve the active `cloud.firestore` release for project `jntuh-notes-6ef74` only.
3. Record release name, ruleset name, createTime, updateTime, and content SHA-256.
4. Require the live hash to remain `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24`, unless a separately reviewed production change has occurred.
5. Require the retrieved content to still contain `match /alerts/{alertId}`, the ingest matches, owner profile writes, and channel delete denial.
6. Stop if the live ruleset identifier or hash has changed. Reconcile again before any publish.

A later publish must save that retrieved live content outside the deploy path, because that saved live text is the production rollback source.

---

## 4. Exact proposed commands and wrong-target risks

These commands are proposals for a later authorized step. This audit did not run the replacement, emulator, or deploy commands.

### 4.1 Commands that are safe to use only after explicit approval

Backup current working-tree rules:

```powershell
Copy-Item -LiteralPath ".\firestore.rules" -Destination ".\firestore.rules.working-tree.bak"
Get-FileHash -Algorithm SHA256 ".\firestore.rules.working-tree.bak"
```

Expected backup hash: `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265`

Replace with the exact reviewed candidate, preserving bytes:

```powershell
Copy-Item -LiteralPath ".\firestore.rules.candidate" -Destination ".\firestore.rules" -Force
Get-FileHash -Algorithm SHA256 ".\firestore.rules"
Get-FileHash -Algorithm SHA256 ".\firestore.rules.candidate"
```

Both hashes must equal `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

Confirm project and intended rules-only publish command:

```powershell
npx firebase use
npx firebase deploy --only firestore:rules --project jntuh-notes-6ef74
```

`firebase use` must print `jntuh-notes-6ef74` before the deploy command is even considered. The deploy command itself still requires a separate explicit human approval after the later checks.

### 4.2 Commands that must not be used for this publish

| Command or action | Risk |
| --- | --- |
| Deploy now, before replacing `firestore.rules` | Publishes working-tree rules and removes live alerts, ingest, profile writes, and admin profile reads |
| `npm run deploy:rules` | Has no `--project` flag, and also deploys `firestore:indexes` |
| `firebase deploy --only firestore:rules` without `--project` | Uses whatever CLI project is active at that moment |
| `firebase deploy --config firebase.staging.json --only firestore:rules` | Targets the staging rules file |
| `firebase deploy --config firebase.e2e.json` | Emulator config, not a production publish path |
| `firebase deploy` with no `--only` | Broader than a rules publish |
| `firebase use jntuh-notes-staging` | Selects the wrong project |
| Console paste of working-tree `firestore.rules` | Same wrong-file publish as deploying the current tree |
| Console paste of the candidate without a later hash check | Easy to paste the wrong buffer |
| Treating the running `8080` emulator as post-replacement evidence | That emulator was started against the pre-replacement working-tree file |

`docs/AUTH.md` documents both `npm run deploy:rules` and `firebase deploy --only firestore:rules --project jntuh-notes-6ef74`. The second command is the safer production form because it names the project and deploys rules only.

`docs/ADMIN_SETUP.md` documents `firebase use jntuh-notes-6ef74` followed by `npm run deploy:rules`. That path still depends on the active CLI project and still deploys indexes.

### 4.3 Wrong-file and wrong-project risks

| Risk | Why it exists now | Required control |
| --- | --- | --- |
| Wrong rules file | `firebase.json` deploys `firestore.rules`, and that file is not the candidate | Replace only with the candidate, then require hash `6D443992...` |
| Wrong project | `deploy:rules` has no `--project`; staging project also exists | Use `--project jntuh-notes-6ef74` and re-check `firebase use` |
| Wrong config | `firebase.staging.json` and `firebase.e2e.json` exist | Use default `firebase.json` only |
| Extra deploy surface | `deploy:rules` includes indexes | Use `--only firestore:rules` |
| Stale live baseline | Production rules can change after this audit | Re-read live rules immediately before publish |
| Emulator false confidence | `8080` is already running the old working-tree rules | After replacement, test a freshly loaded copy of `firestore.rules` |

---

## 5. Safe sequence

The following sequence is the proposed later path. This audit did not execute it.

1. **Reconfirm candidate identity.**  
   `firestore.rules.candidate` must still hash to `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

2. **Back up the current working-tree `firestore.rules`.**  
   Copy it to `firestore.rules.working-tree.bak`. Confirm the backup hash is `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265`. This backup preserves the current local Student Experience file. It is not the production rollback source.

3. **Back up the live production rules.**  
   Re-read the live ruleset and save that exact content as the production rollback file. Confirm its hash is `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` and that the ruleset is still `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4`, unless a separately reviewed live change has occurred.

4. **Replace `firestore.rules` with the exact reviewed candidate.**  
   Copy `firestore.rules.candidate` onto `firestore.rules`. Do not edit the copied text.

5. **Verify the copied file hash.**  
   `firestore.rules` and `firestore.rules.candidate` must both hash to `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`. If the hash differs, stop and restore the working-tree backup. Do not deploy.

6. **Run the relevant emulator suites against the replaced `firestore.rules`.**  
   Load that exact file into a local demo emulator. Do not use production. Required suites:
   - dedicated reconciliation suite, previously **121/121** against the candidate
   - `scripts/test-student-data-rules.mjs`, previously **93/93** against the candidate
   - `collector/tests/rules/firestore.rules.test.mjs`, previously **12/12** against the candidate
   - `collector/tests/rules/staging.rules.test.mjs`, previously **36/36** with the candidate as the public ruleset  
   The existing `8080` emulator must not be treated as that evidence unless a later authorized step reloads it from the replaced file. This audit did not start, stop, or reload any emulator.

7. **Re-read live production rules immediately before publishing.**  
   Follow section 3.1. Stop if the live ruleset changed.

8. **Obtain explicit human approval before deployment.**  
   The approval must name:
   - project `jntuh-notes-6ef74`
   - file `firestore.rules`
   - hash `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`
   - command `firebase deploy --only firestore:rules --project jntuh-notes-6ef74`  
   Approval of this audit is not that deployment approval. This audit does not deploy.

9. **Publish only after that approval.**  
   Run the approved rules-only command against `jntuh-notes-6ef74`.

10. **Verify the published ruleset afterward.**  
    Follow section 6.2.

---

## 6. Rollback procedure

### 6.1 What to keep before any publish

Keep all three of these:

| Artifact | Hash | Use |
| --- | --- | --- |
| Live production rules backup | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` | Production rollback source |
| Current live ruleset name | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` | Identify the pre-publish release |
| Working-tree `firestore.rules` backup | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` | Local file restore only |

Production rollback must republish the saved **live** rules, or otherwise restore ruleset `d55ccb3b-f06c-42ad-a37b-a5e8692b9da4`. Production rollback must not publish the working-tree Student Experience file. That file has no `alerts` match and would remove live production permissions.

If replacement happens and the copied `firestore.rules` hash is wrong, restore `firestore.rules.working-tree.bak` locally and stop. No production rollback is needed if nothing was published.

### 6.2 How to verify the published ruleset afterward

After an approved publish:

1. Re-read the live `cloud.firestore` release for `jntuh-notes-6ef74`.
2. Confirm the ruleset name changed from `d55ccb3b-f06c-42ad-a37b-a5e8692b9da4`.
3. Confirm release `updateTime` is later than `2026-10-17T10:20:55.267226Z`.
4. Confirm the retrieved content SHA-256 is `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.
5. Confirm the published text still contains:
   - `match /alerts/{alertId}`
   - `match /ingestItems/{itemId}`
   - owner profile create/update
   - channel delete denial
   - the seven owner-only Student Experience subcollections
6. If the published hash does not match the candidate, republish the saved live backup to `jntuh-notes-6ef74` and re-read again.

A matching published hash is the primary verification. Application smoke checks can follow, but they do not replace the live rules re-read.

---

## 7. Outstanding test limitations

The candidate review executed these suites against `firestore.rules.candidate`:

| Suite | Last executed result |
| --- | --- |
| Dedicated reconciliation suite | **121/121 passed** |
| `scripts/test-student-data-rules.mjs` | **93/93 passed** |
| `collector/tests/rules/firestore.rules.test.mjs` | **12/12 passed** |
| `collector/tests/rules/staging.rules.test.mjs` | **36/36 passed** |
| `collector/tests/safety.test.mjs` | **20/21 passed** |

This read-only audit did not re-run those suites.

The safety suite failure remains unrelated to the candidate: root `package.json` has no `scripts.collector` or `scripts.test:collector`.

These suites could not load during the candidate review, and they still cannot be claimed as passing:

- `collector/tests/stagingDatabase.test.mjs`
- `collector/tests/rules/ingest.promotion.rules.test.mjs`
- `collector/tests/rules/ingest.e2e.rules.test.mjs`
- `collector/tests/rules/collector.staging.rules.test.mjs`

The load error was:

```
SyntaxError: The requested module './firebase.js' does not provide an export named 'getStagingApp'
```

`src/lib/ingest.js` still imports `getStagingApp`. `src/lib/firebase.js` still does not export it.

After any later replacement of `firestore.rules`, the relevant emulator suites must be run again against the copied file. Earlier candidate results are not a substitute for that post-copy run.

Live ingest retention and the live `validAlert` write contract remain preserved on purpose. Changing those permissions is a separate decision from this Student Experience publish.

---

## 8. Pre-deployment checks

Before any later deployment approval, all of the following must be true:

1. `firestore.rules.candidate` still hashes to `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.
2. Working-tree `firestore.rules` has been backed up.
3. Live production rules have been backed up from a fresh read-only retrieval.
4. `firestore.rules` has been replaced with the candidate and hashes to `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.
5. `firebase.json` still names `firestore.rules`.
6. The relevant emulator suites have passed against that replaced file.
7. Live production rules have been re-read immediately before publish and still match the expected live baseline, or any live change has been separately reviewed.
8. `firebase use` is `jntuh-notes-6ef74`.
9. The proposed command is `firebase deploy --only firestore:rules --project jntuh-notes-6ef74`.
10. A human has given explicit deployment approval for that project, file, hash, and command.

None of checks 2 through 10 has been completed. This audit completed the current identity, config, project, and live re-read checks only.

---

## 9. Final verdict

### **NOT READY**

The reviewed candidate is intact. `firestore.rules.candidate` still hashes to `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`. `firebase.json` still points to `firestore.rules`. The intended project is `jntuh-notes-6ef74`. The live ruleset was re-read and is unchanged.

The repository is not ready for explicit deployment approval because the file Firebase would publish today is working-tree `firestore.rules`, SHA-256 `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265`. That file is not the candidate. A deploy from the current tree would publish the wrong rules.

Deployment approval should wait until the documented backup, replacement, copied-file hash check, emulator re-run, and immediate pre-publish live re-read have been completed and shown to the approver.

This audit did not replace `firestore.rules`, did not deploy, did not commit or push, and did not change Firebase settings, production data, or existing emulators.
