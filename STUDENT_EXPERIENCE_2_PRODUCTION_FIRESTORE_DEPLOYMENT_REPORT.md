# Student Experience 2.0 — Production Firestore Deployment

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Authorized production preflight and Firestore rules deployment. Application source, indexes, production data, and both backup files were not modified. Nothing was committed or pushed.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Production project:** `jntuh-notes-6ef74`  
**Approved rules hash:** `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`

The user explicitly authorized the final production preflight and deployment. This report records the checks, the deploy, and the independent post-deploy verification.

---

## 1. Preflight checks and hashes

| Check | Result |
| --- | --- |
| `firebase use` | `jntuh-notes-6ef74` |
| `.firebaserc` production alias | `jntuh-notes-6ef74` |
| `firebase.json` rules path | `firestore.rules` |
| `firestore.rules` exists | Yes |
| `firestore.rules` SHA-256 | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| `firestore.rules.candidate` SHA-256 | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| `firestore.rules.working-tree.bak` exists | Yes |
| Working-tree backup SHA-256 | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` |
| `firestore.rules.production-live-backup` exists | Yes |
| Production live backup SHA-256 | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |

All required preflight hashes matched. The hashes were checked again immediately before deploy and remained unchanged. Neither backup was overwritten.

Local `firestore.indexes.json` SHA-256 remained `6742255415C36DAF631B52F233039190AF819205CC41FA58D07DD7D9E180C2B9`. The indexes file was not modified.

---

## 2. Live ruleset identity before deployment

The active `cloud.firestore` release was retrieved read-only through the Firebase Rules API immediately before deploy.

| Field | Value |
| --- | --- |
| Retrieval time | `2026-12-19T08:48:15.693Z` |
| Account | `jagadishnaikoti@gmail.com` |
| Project | `jntuh-notes-6ef74` |
| Release | `projects/jntuh-notes-6ef74/releases/cloud.firestore` |
| Ruleset | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` |
| Release createTime | `2026-10-11T18:11:35.382667Z` |
| Release updateTime | `2026-10-17T10:20:55.267226Z` |
| Live SHA-256 | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |
| Content length | 11416 characters |

The live ruleset identifier and hash matched the expected pre-deploy values. Deployment was not blocked.

---

## 3. Deployment command and CLI result

Exact command executed:

```powershell
npx firebase deploy --only firestore:rules --project jntuh-notes-6ef74
```

`npm run deploy:rules` was not used. Hosting and other Firebase services were not deployed.

CLI exit code: `0`

Actual CLI output:

```
=== Deploying to 'jntuh-notes-6ef74'...

i  deploying firestore
i  firestore: ensuring required API firestore.googleapis.com is enabled...
i  firestore: ensuring required API firestore.googleapis.com is enabled...
i  firestore: reading indexes from firestore.indexes.json...
i  cloud.firestore: checking firestore.rules for compilation errors...
+  cloud.firestore: rules file firestore.rules compiled successfully
i  firestore: uploading rules firestore.rules...
+  firestore: released rules firestore.rules to cloud.firestore

+  Deploy complete!

Project Console: https://console.firebase.google.com/project/jntuh-notes-6ef74/overview
```

Warning: the CLI printed `firestore: reading indexes from firestore.indexes.json...` even though the command was `--only firestore:rules`. The CLI success lines reported only that rules were compiled, uploaded, and released to `cloud.firestore`. No index-deploy success line appeared. Local `firestore.indexes.json` was not modified.

npm also printed: `Unknown env config "devdir". This will stop working in the next major version of npm.`

---

## 4. Published ruleset identity and hash

The active production release was retrieved again after deploy, independently of the CLI success message.

| Field | Value |
| --- | --- |
| Retrieval time | `2026-12-19T08:48:49.287Z` |
| Account | `jagadishnaikoti@gmail.com` |
| Project | `jntuh-notes-6ef74` |
| Release | `projects/jntuh-notes-6ef74/releases/cloud.firestore` |
| Previous ruleset | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` |
| Published ruleset | `projects/jntuh-notes-6ef74/rulesets/2c3cfcfb-bbba-4d28-a12a-6a9bfcd8aeed` |
| Release createTime | `2026-10-11T18:11:35.382667Z` |
| Release updateTime | `2026-12-19T08:48:43.862231Z` |
| Published SHA-256 | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Published content length | 24298 bytes |
| Published content equals local `firestore.rules` | Yes |

The published hash equals the approved candidate hash. Rollback was not required. Both backup files remained unchanged after deploy.

---

## 5. Post-deployment verification

The retrieved published rules were checked directly.

| Requirement | Result |
| --- | --- |
| New ruleset is active | Yes. Ruleset changed from `d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` to `2c3cfcfb-bbba-4d28-a12a-6a9bfcd8aeed` |
| Published SHA-256 equals approved candidate | Yes. `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` |
| Alerts rules present | Yes. `match /alerts/{alertId}` with published public read, admin `validAlert` writes, delete denied |
| Ingest rules present | Yes. `ingestItems`, `ingestRuns`, and `ingestSourceHealth` remain present |
| Seven Student Experience subcollections present | Yes. `preferences`, `bookmarks`, `notes`, `exams`, `progress`, `practiceSessions`, `activity` |
| Student subcollections owner-only | Yes. Every student `allow` line is keyed by `isOwner(uid)`. None of those blocks grants `isAdmin()` |
| Parent profile permissions | Yes. Owner or admin read; owner create/update; delete denied; admin write |
| Channel permissions | Yes. Admin or active-channel read; admin create/update; delete denied |

Published parent profile block:

```
allow read: if (isSignedIn() && request.auth.uid == uid) || isAdmin();
allow create: if isSignedIn() && request.auth.uid == uid
  && validProfileCreate(request.resource.data);
allow update: if isSignedIn() && request.auth.uid == uid
  && validProfileUpdate(request.resource.data, resource.data);
allow delete: if false;
allow write: if isAdmin();
```

Published channel block:

```
allow read: if isAdmin() || resource.data.active == true;
allow create, update: if isAdmin() && validChannel(request.resource.data);
allow delete: if false;
```

---

## 6. Warnings and failures

No preflight mismatch occurred. No deploy failure occurred. The published hash matched, so rollback was not executed.

Recorded warnings:

1. Firebase CLI printed that it was reading indexes from `firestore.indexes.json` during a rules-only deploy. The released artifact reported by the CLI was rules only.
2. npm printed the `devdir` env-config warning.

No production data was read or written by this deployment step, other than publishing the Firestore ruleset.

---

## 7. Git status

Nothing was staged, committed, or pushed. `git add -A` was not used.

`firestore.rules` remains a modified tracked file. Its current hash is the published hash `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

Untracked deployment artifacts:

- `firestore.rules.candidate`
- `firestore.rules.working-tree.bak`
- `firestore.rules.production-live-backup`
- `STUDENT_EXPERIENCE_2_PRODUCTION_FIRESTORE_DEPLOYMENT_REPORT.md`

Unrelated working-tree changes remain present, including previously modified application and collector files and untracked Student Experience files and reports.

---

## 8. Final verdict

### **DEPLOYMENT SUCCESSFUL — HASH VERIFIED**

The approved Firestore rules were published to `jntuh-notes-6ef74` with:

```powershell
npx firebase deploy --only firestore:rules --project jntuh-notes-6ef74
```

The live published ruleset is `projects/jntuh-notes-6ef74/rulesets/2c3cfcfb-bbba-4d28-a12a-6a9bfcd8aeed`. The independently retrieved published SHA-256 is `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

Alerts, ingest, parent profile, channel, and all seven owner-only Student Experience subcollections are present in the published rules.

Nothing was committed or pushed.
