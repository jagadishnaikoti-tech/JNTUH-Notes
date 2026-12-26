# Student Experience 2.0 — Production Firestore Rules Reconciliation

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Mode:** Read-only production access. No rules were deployed. `firestore.rules`, application source, Firebase project selection, git state, and production data were not modified.  
**Branch:** `main`  
**HEAD:** `862adf8962c5451c1c42ecedbeab54da1efda75c`  
**Intended Firebase project:** `jntuh-notes-6ef74`  
**Intended production rules file:** `firestore.rules`

This reconciliation re-read the live published Firestore ruleset. It did not substitute local Git rules for that live evidence.

---

## 1. Production live rules evidence

### 1.1 Firebase project verification

The active Firebase project was checked explicitly. Project selection was not changed.

| Check | Result |
| --- | --- |
| `firebase projects:list` | `jntuh-notes-6ef74` (`Jntuh Notes`, ACTIVE) and `jntuh-notes-staging` |
| `firebase use` | `jntuh-notes-6ef74` |
| `.firebaserc` production alias | `jntuh-notes-6ef74` |
| Retrieval account | `jagadishnaikoti@gmail.com` |
| Retrieval project argument | `jntuh-notes-6ef74` |

The currently selected CLI project matches the intended production project. Staging is a separate project and was not used as a substitute for production rules.

### 1.2 Live ruleset retrieval

Firebase CLI 15.34.0 has no standalone `firestore:rules` pull command. The live ruleset was retrieved read-only through the Firebase Rules API used by firebase-tools (`listAllReleases`, `getLatestRulesetName`, `getRulesetContent`). Nothing was deployed.

The live ruleset was retrieved three times. All retrievals returned the same ruleset identifier and the same content hash.

| Field | Value |
| --- | --- |
| First retrieval | `2026-12-19T08:10:32.269Z` |
| Confirmed retrieval | `2026-12-19T08:13:27.831Z` |
| Continuation retrieval | `2026-12-19T08:19:51.489Z` |
| Project | `jntuh-notes-6ef74` |
| Release | `projects/jntuh-notes-6ef74/releases/cloud.firestore` |
| Ruleset | `projects/jntuh-notes-6ef74/rulesets/d55ccb3b-f06c-42ad-a37b-a5e8692b9da4` |
| Release createTime | `2026-10-11T18:11:35.382667Z` |
| Release updateTime | `2026-10-17T10:20:55.267226Z` |
| Files | 1 (`firestore.rules`) |
| Live content SHA-256 | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` |
| Live content length | 11416 characters / 254 lines |

Live rules retrieval succeeded. This reconciliation is therefore not BLOCKED.

The live ruleset content is byte-identical to `firestore.rules` on branches `feat/homepage-latest-alerts`, `chore/seo-cleanup`, and `fix/vercel-spa-rewrite`. It is not identical to current `main`.

### 1.3 Live collection matches

Live production currently matches:

- `analyticsEvents/{eventId}`
- `analyticsDaily/{date}`
- `channels/{channelId}`
- `alerts/{alertId}`
- `ingestItems/{itemId}`
- `ingestRuns/{runId}`
- `ingestSourceHealth/{sourceId}`
- `settings/public`
- `users/{uid}`

Unmatched paths are default-denied. Live rules contain no Student Experience subcollections under `users/{uid}`.

### 1.4 Live `alerts` match exists

Yes. Live production contains `match /alerts/{alertId}`.

Exact live permissions:

```
allow read: if isAdmin() || resource.data.status == 'published';
allow create, update: if isAdmin() && validAlert(request.resource.data);
allow delete: if false;
```

Exact live `validAlert` conditions:

- Allowed keys: `title`, `summary`, `category`, `sourceName`, `sourceUrl`, `publishedAt`, `deadlineAt`, `status`, `pinned`, `audience`, `tags`, `verifiedAt`, `verifiedBy`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt`, `schemaVersion`
- Required keys: `title`, `summary`, `category`, `sourceUrl`, `status`, `pinned`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt`, `schemaVersion`
- `title` is a string of length 3–200
- `summary` is a string of length 1–600
- `category` is one of `exams`, `timetable`, `calendar`, `results`, `admissions`, `scholarship`, `deadline`, `general`
- `sourceName` is a string of max length 80
- `sourceUrl` is a string of max length 500 matching `^https?://.+`
- `status` is `draft` or `published`
- `pinned` is a bool
- `schemaVersion` is a number
- `createdAt` and `updatedAt` are timestamps
- `createdBy` and `updatedBy` are strings of max length 200
- Optional `publishedAt` / `deadlineAt` / `verifiedAt` are null or timestamps
- Optional `verifiedBy` is a string of max length 200
- If `status == 'published'`, `verifiedAt` must be a timestamp and `verifiedBy` must be a non-empty string
- Optional `audience` and `tags` are lists

Live write rules do **not** require the stricter later workflow from commit `23d2cad`. An administrator may create a published alert directly if the document already carries valid verification metadata. An administrator may also update a draft into a published alert in one write if the resulting document satisfies `validAlert`.

### 1.5 Other live contracts that current `main` does not have

| Collection | Live permission |
| --- | --- |
| `channels/{channelId}` delete | `allow delete: if false;` |
| `users/{uid}` read | owner **or** admin |
| `users/{uid}` create | owner, `validProfileCreate` |
| `users/{uid}` update | owner, `validProfileUpdate` |
| `users/{uid}` delete | `false`; admin `allow write: if isAdmin()` still grants admin create/update |
| `ingestItems/{itemId}` | admin read; client create false; admin review-only update; delete false |
| `ingestRuns/{runId}` | admin read; write false |
| `ingestSourceHealth/{sourceId}` | admin read; write false |

Live profile create does not require `createdAt == request.time`. Live profile validators allow only `displayName`, `email`, `createdAt`, and `updatedAt`, and they reject extra fields such as `admin`.

---

## 2. Existing alerts rules and application dependencies

### 2.1 What the alerts collection is used for

`alerts/{alertId}` is the JNTUH Alert Radar collection. Public visitors are meant to read published notices. Administrators create drafts, verify them, publish them, and unpublish them. `src/lib/alerts.js` owns the collection. Public reads query `status == "published"`. `src/lib/ingest.js` writes production alert drafts during notice promotion.

The live rules comment and `src/lib/alerts.js` describe delete as an admin operation. Live rules deny client delete (`allow delete: if false`). `deleteAlert()` would therefore fail against the current live ruleset.

### 2.2 Git history

| Source | `alerts` match | Ingest matches | Notes |
| --- | --- | --- | --- |
| Live production | Yes | Yes | SHA-256 `D227AEBE...` |
| `feat/homepage-latest-alerts` | Yes | Yes | Identical to live |
| `chore/seo-cleanup` | Yes | Yes | Identical to live |
| `fix/vercel-spa-rewrite` | Yes | Yes | Identical to live |
| `feat/automatic-alert-collection` | Yes | No | Identical to `23d2cad` |
| Commit `23d2cad` (`2026-10-27`) | Yes | No | Stricter alerts workflow; ingest moved to staging comments |
| Commit `ac50038` (parent of `17b1b2f`) | Yes | No | Same alerts/ingest contract as `23d2cad` |
| Commit `17b1b2f` (`2026-12-12`) | No | No | Removed 149 lines from `firestore.rules`, including alerts |
| Current `main` HEAD | No | No | Same rules blob as `17b1b2f` |
| `origin/main` | No | No | Same as HEAD |
| Working-tree `firestore.rules` | No | No | HEAD plus Student Experience subcollections |

Current `main` lost the alerts match in `17b1b2f`. That commit also changed `src/App.jsx`. HEAD `src/App.jsx` has no `/alerts` route. The homepage-alerts branch still routes `/alerts`, `/alerts/:id`, `/admin/alerts`, and `/admin/ingest`.

### 2.3 Application code that still reads or writes alerts

These files still exist on the current working tree:

- `src/lib/alerts.js` — public published reads; admin create/update/verify/publish/unpublish/delete
- `src/pages/AlertRadar.jsx`, `src/pages/AlertDetail.jsx`, `src/components/LatestAlerts.jsx`
- `src/pages/admin/AdminAlerts.jsx`, `src/pages/admin/AdminIngest.jsx`
- `src/lib/ingest.js` — promotion writes production `alerts`
- `tests/alerts.test.mjs`, `tests/ingest.test.mjs`
- `collector/tests/rules/firestore.rules.test.mjs` — expects public reads of published alerts and the later `23d2cad` verification workflow
- `.github/workflows/collect-alerts.yml`

Current `main` / working-tree routing does **not** mount those pages:

- `src/App.jsx` has no `/alerts` route
- `src/pages/admin/AdminApp.jsx` routes only dashboard, analytics, pdf-activity, and channels
- `https://jntuh-notes.vercel.app/` currently renders no Latest Alerts section
- `https://jntuh-notes.vercel.app/alerts` returned HTTP 404

### 2.4 Whether the live application still depends on alerts

The currently deployed public site does not expose Alert Radar routes. Current `main` also does not route those pages.

That is not the same as proving the collection is unused.

- Live rules still grant published-alert reads and admin writes.
- Alert Radar source, collector promotion, and collector tests still depend on `alerts`.
- Other branches still ship the public and admin Alert Radar UI.
- Production document contents were not read, because this task forbids production data access.

Removing the live `alerts` match would therefore:

- deny any remaining client, admin script, or restored Alert Radar UI
- break a later restore of the homepage-alerts or automatic-collection branches
- make published-alert reads fail closed even if documents still exist

Alerts functionality is still required in the production ruleset until an explicit, separately approved decision removes both the live permission and any remaining dependents.

### 2.5 Exact existing access contract to preserve

Preserve the **live** alerts contract, not the later `23d2cad` contract and not the current `main` omission:

1. Anyone, including a guest, may read an alert only when `status == 'published'`.
2. An administrator may read drafts and published alerts.
3. Only an administrator may create or update, and only when `validAlert` succeeds.
4. A published alert must carry `verifiedAt` as a timestamp and a non-empty `verifiedBy`.
5. Client delete is denied.
6. Do not silently upgrade live writes to the `23d2cad` transition rules as part of Student Experience reconciliation.

---

## 3. Differences between production, main, and working-tree rules

### 3.1 File identities

| File | SHA-256 / git blob | Lines | `alerts` | ingest | channel delete | parent profile |
| --- | --- | --- | --- | --- | --- | --- |
| Live production | `D227AEBE13A4A879A40AD605306459BF7769DCE24A4BC1041F9AED690D6C9B24` | 254 | Yes | Yes | `false` | owner create/update; owner or admin read; admin write |
| `main` HEAD `firestore.rules` | blob `bff87284a471190155762ad387f822878a30cdd8` | 113 | No | No | admin | owner read; admin write only |
| Working-tree `firestore.rules` | `67C63B687A23AD96467776BC06749183821A8A4088BA4F785C9942469B574265` | 411 | No | No | admin | owner read; admin write only; plus Student Experience subcollections |
| Proposed reconciliation | `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427` | 555 | Yes | Yes | `false` | live parent contract plus Student Experience subcollections |

Working-tree `firestore.rules` remains the pre-existing Student Experience modification. This reconciliation did not edit it.

### 3.2 Live versus current `main`

Publishing HEAD `firestore.rules` would:

- remove `alerts` and make published-alert reads fail closed
- remove live ingest matches
- change channel delete from denied to admin-allowed
- remove student profile create/update
- remove admin profile read
- leave Student Experience subcollections unmatched and therefore denied

### 3.3 Live versus working-tree Student Experience rules

The working-tree file adds owner-only student subcollections and keeps the HEAD parent-profile contract. It still has no `alerts` match and no ingest matches. Publishing it would cause the same live-permission loss as HEAD, plus it would open student subcollections that live rules currently deny by default.

The working-tree parent contract is also narrower than live:

- HEAD/working tree: students cannot create or update `users/{uid}`
- Live: students can create and update their own profile with the field whitelist
- Current app code still calls `ensureUserProfile()` and `updateUserProfile()` on sign-in and account update

### 3.4 Live versus later Git alerts/ingest design

`23d2cad` and current collector tests expect:

- stricter alerts create/update transitions
- ingest collections absent from the production project, therefore default-denied even for admin

Live production still has the older ingest matches and the looser live alerts writes. This reconciliation preserves live production, because the objective is to avoid removing existing production permissions. Changing ingest or alerts writes would be a separate security change, not a Student Experience publish.

### 3.5 Existing application compatibility notes

| Feature | Current code | Live rules | Working-tree / HEAD rules |
| --- | --- | --- | --- |
| Analytics event create | `src/lib/analytics.js` | allowed if valid | same |
| Public active channels | `src/lib/channels.js` | allowed | same |
| Admin channel delete | `AdminChannels.jsx` calls `deleteChannel()` | denied | allowed |
| Student profile sync | `src/lib/userProfile.js` | allowed for owner | denied for owner |
| Alert Radar | source present; current routes absent | published reads allowed | denied |
| Ingest admin review | source present; current admin routes absent | admin read / review update allowed | denied |
| Student Experience subcollections | working-tree student libraries | default deny | owner-only allow |

`settings/public` remains in all three rulesets. Current `src/` has no settings reader. The live contract is still preserved.

---

## 4. Proposed reconciliation

The proposed file starts from the live production ruleset, then adds only:

1. Student Experience helper functions
2. A threat-model comment for owner-scoped student records
3. Owner-only nested matches under `users/{uid}` for `preferences`, `bookmarks`, `notes`, `exams`, `progress`, `practiceSessions`, and `activity`

It does **not** adopt the working-tree parent-profile narrowing, the working-tree channel-delete change, or the current `main` omission of alerts and ingest.

Preserved from live production:

- analytics create/read/deny-update-delete
- analyticsDaily admin read, no client write
- channels public active read, admin create/update, delete false
- alerts published public read, admin `validAlert` writes, delete false
- ingest admin read and review-only item updates
- `settings/public` world read, admin write
- parent profile owner create/update, owner or admin read, admin write, delete false
- default deny

Added from the approved Student Experience rules:

- owner-only access keyed by the path UID
- admin claim does not open another student's private subcollections
- guests cannot read or write those subcollections
- create timestamps must equal `request.time`
- `createdAt` is immutable on update
- extra-field rejection on student documents

The actual repository file `firestore.rules` was not replaced with this proposal. The complete proposed text is in Appendix A. Proposed SHA-256: `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

Diff of proposed versus live is additive: helper functions, the student threat-model comment, and the nested owner matches. No live `allow` rule was removed or rewritten.

---

## 5. Test evidence

Tests ran only against a local Firestore emulator. Production was not used.

| Item | Value |
| --- | --- |
| Emulator project | `demo-jntuh-recon` |
| Emulator host | `127.0.0.1:8088` |
| Emulator hub | `4410` |
| Rules loaded by emulator | proposed reconciled file |
| Existing Student Experience emulator | left running on `127.0.0.1:8080` with working-tree `firestore.rules` |

The dedicated reconciliation suite is the executed evidence for this report. It covers alerts, Student A/B isolation, admin private-data denial, guest denial, all Student Experience collections, and existing collection compatibility.

### 5.1 Dedicated reconciliation suite

First execution: **118/119**. The single failure was a test defect: `setDoc` on a missing `analyticsEvents` document is a create, and live rules allow a valid anonymous create. That assertion was corrected to update/delete an existing event.

Second execution of the corrected suite: **121/121 passed**.

Continuation re-run after the `2026-12-19T08:19:51.489Z` live retrieval: **121/121 passed**. The proposed file hash remained `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`.

Covered and passed:

- Student A can create and read own `bookmarks`, `notes`, `exams`, `progress`, `practiceSessions`, `activity`, and `preferences`
- Student B cannot read or write Student A records in those collections
- Guests cannot read or write those collections
- Admin cannot read or write Student A private subcollections, including listing notes
- Student A cannot change note `createdAt`
- Extra bookmark fields and non-Kolkata exam timezones are rejected
- Live profile contract: owner create/update, cross-student denial, guest denial, extra `admin` field denial, delete denial, admin read/write
- Alerts: guest published read and published query; guest/student draft denial; guest list-all denial; guest/student write denial; admin draft read/create/update; admin create of a verified published alert, matching live `validAlert`; unverified publish denial; delete denial; unknown category denial
- Analytics: guest valid create; guest cannot read/update/delete; admin can read and cannot update; `analyticsDaily` admin read, no client write
- Channels: guest active read; guest inactive denial; admin inactive read and update; admin delete denial; student write denial
- Settings: guest read; guest/student write denial; admin write
- Ingest: guest/student read denial; admin read; client create denial; admin review update; identity-field rewrite denial; delete denial; runs/health admin read and write denial
- Default deny on an unrelated collection for guest, student, and admin

### 5.2 Existing Student Experience suite against the proposed rules

`scripts/test-student-data-rules.mjs` was also executed against the same emulator and proposed rules.

Result: **89/90 passed**. The continuation re-run produced the same **89/90** result and the same single profile-write mismatch.

The single failure:

```
FAIL  Student A cannot write users/student-a profile (unexpectedly allowed)
```

That suite was written against the HEAD / working-tree parent contract, which denies student profile writes. Live production and the proposed reconciliation allow an owner to create `users/{uid}`. The failure is an expected contract mismatch, not a Student A/B isolation failure. All student subcollection isolation assertions in that suite passed.

### 5.3 Suites not re-run as passing evidence

- `collector/tests/rules/firestore.rules.test.mjs` was not executed against the proposed file. Those tests load repository `firestore.rules`, expect ingest collections to be absent from production, and expect the later `23d2cad` alerts workflow. They would not be a valid pass/fail measure of the live-preserving proposal.
- The earlier recorded 31/31 and 90/90 Student Experience results were not reused as evidence for this reconciliation.

No test result in this report is claimed unless it was executed in this reconciliation.

---

## 6. Remaining risks

| Risk | Severity | Notes |
| --- | --- | --- |
| Publishing current working-tree `firestore.rules` | High | Would remove live alerts, ingest, student profile writes, and admin profile reads, and would allow admin channel delete. |
| Publishing current `main` `firestore.rules` | High | Same live-permission loss, and Student Experience paths would remain denied. |
| Proposed file is not yet the repository `firestore.rules` | High | This task forbade editing that file. A later publish review must use the reconciled text, not the current working-tree file. |
| Live ingest still present on production | High | Later Git and collector tests expect production default-deny for ingest. Live still grants admin ingest access. Dropping it is a separate permission change. |
| Live alerts writes are looser than `23d2cad` | Medium | Admin can create a published alert that already has verification metadata. Reconciliation preserved live behavior. |
| Current `main` UI does not route Alert Radar | Medium | Production `/alerts` is 404, but source, other branches, and live rules still depend on the collection. |
| `deleteAlert()` and `deleteChannel()` disagree with live rules | Medium | Both client helpers attempt deletes that live rules deny. |
| Existing 90-test student suite assumes HEAD profile writes are denied | Medium | It fails one assertion against the live/proposed parent contract. |
| Collector production rules tests disagree with live rules | Medium | They expect no production ingest match and stricter alerts transitions. |
| Live profile timestamps are not bound to `request.time` | Medium | Student subcollections require `request.time`; parent profiles do not. This is the live contract. |
| Channel and alert URL regexes have no trailing `$` | Low | Live `validChannel` / `validAlert` use `^https?://.+`. |
| Admin can write parent profiles, not private student subcollections | Low | Matches live parent access plus the approved Student Experience isolation rule. |
| Production rules can change after this retrieval | Medium | Re-read the live ruleset immediately before any future publish. |
| `deploy:rules` has no `--project` flag | Medium | A future publish must still confirm `--project jntuh-notes-6ef74`. |
| Frontend deploy before reconciled rules | High | Student pages would fail until owner subcollection rules exist. |

This reconciliation did not read production `alerts` documents, so it cannot say whether published alerts currently exist.

---

## 7. Final approval recommendation

### **DO NOT APPROVE**

Do not publish the current working-tree `firestore.rules` to `jntuh-notes-6ef74`.

Do not publish current `main` `firestore.rules` either.

The live ruleset was re-read. It contains the `alerts` match, ingest matches, student-writable profiles, admin profile reads, and channel delete denial. The working-tree Student Experience file omits those live permissions. Publishing it would remove existing production access.

The proposed reconciliation in Appendix A preserves the live production contract and adds the approved owner-only Student Experience collections. The dedicated emulator suite for that proposal passed **121/121**, including the continuation re-run after the latest live retrieval. That is evidence for the proposal text. It is not production-deploy approval.

Production deployment remains unapproved in this review because:

1. This task was read-only and forbade deploy.
2. The proposed reconciled text has not been adopted as repository `firestore.rules`.
3. Existing repository suites still encode HEAD or later-Git contracts that disagree with live production.
4. Live ingest retention versus the later staging design needs an explicit decision before any later rules change that would remove those matches.
5. Any future publish must re-read the live ruleset and confirm `--project jntuh-notes-6ef74`.

A later approval review can reconsider the Appendix A proposal only after that file is the exact publish candidate, the live ruleset is re-read again, and the repository tests are aligned to the live-preserving contract.

This reconciliation did not modify `firestore.rules`, application source, production data, Firebase settings, or git history. Nothing was committed, pushed, or deployed.

---

## Appendix A — Proposed complete reconciled rules

SHA-256: `6D443992B4571FEF0C221ABDEB88296E22D0C5BDAFD568427AC74DA68F092427`

```
rules_version = '2';

// ===========================================================================
// JNTUH Notes - Cloud Firestore security rules
//
// Threat model
//   * Visitors are anonymous and may only CREATE validated analytics events.
//     They can never read other visitors' events, update or delete anything.
//   * Only an authenticated administrator may read analytics or manage
//     channels, alerts and settings. "Administrator" means a Firebase Auth user
//     carrying the custom claim `admin == true`. Creating an account never
//     grants this - the claim is set out-of-band with the Admin SDK (see
//     scripts/set-admin.mjs).
//   * Alert Radar visitors may read PUBLISHED alerts only; every alert write
//     (create/update/publish/unpublish/delete) is admin-only.
//   * Daily aggregates are written only by a trusted backend; the client can
//     never write them.
//   * Student personal records live in owner subcollections under users/{uid}.
//     Ownership is the authenticated UID in the path. An admin claim does not
//     grant access to another student's notes, bookmarks, exams or history.
//
// Deploy with:  firebase deploy --only firestore:rules
// ===========================================================================

service cloud.firestore {
  match /databases/{database}/documents {

    // ---- helpers -----------------------------------------------------------

    function isSignedIn() {
      return request.auth != null;
    }

    // Server-enforced administrator check. Never trust the client UI alone.
    function isAdmin() {
      return isSignedIn() && request.auth.token.admin == true;
    }

    function isString(v, maxLen) {
      return v is string && v.size() <= maxLen;
    }

    function isOwner(uid) {
      return isSignedIn() && request.auth.uid == uid;
    }

    function isNonEmptyString(v, maxLen) {
      return isString(v, maxLen) && v.size() >= 1;
    }

    // Google Drive file / folder identifiers used by the local PDF catalog.
    function isResourceId(v) {
      return v is string
        && v.size() >= 20
        && v.size() <= 64
        && v.matches('^[A-Za-z0-9_-]+$');
    }

    function isSafeDocId(v) {
      return v is string
        && v.size() >= 8
        && v.size() <= 128
        && v.matches('^[A-Za-z0-9_-]+$');
    }

    function optionalString(d, key, maxLen) {
      return !(key in d) || isString(d[key], maxLen);
    }

    function optionalResourceId(d, key) {
      return !(key in d) || d[key] == '' || isResourceId(d[key]);
    }

    function optionalYearId(d) {
      return !('yearId' in d)
        || d.yearId == null
        || (d.yearId is int && d.yearId >= 1 && d.yearId <= 4);
    }

    function isCreateTimestamp(d, key) {
      return key in d && d[key] is timestamp && d[key] == request.time;
    }

    function unchanged(d, existing, key) {
      return d[key] == existing[key];
    }


    // ---- analyticsEvents/{eventId} ----------------------------------------
    // Append-only, anonymous, validated event stream. This is the dashboard's
    // source of truth.

    function validEvent(d) {
      return d.keys().hasOnly([
          'type', 'path', 'title', 'docId', 'docTitle', 'subject', 'yearId',
          'yearName', 'action', 'sourcePath', 'sourceTitle', 'visitorId',
          'sessionId', 'ts', 'tsClient'
        ])
        && d.keys().hasAll(['type', 'visitorId', 'sessionId', 'ts'])
        && d.type in ['page_view', 'pdf_click']
        && isString(d.visitorId, 100) && d.visitorId.size() >= 8
        && isString(d.sessionId, 100) && d.sessionId.size() >= 8
        && d.ts is timestamp
        // page_view must reference a path
        && (d.type != 'page_view' || isString(d.path, 300))
        // pdf_click must reference a document and a known action
        && (d.type != 'pdf_click' || (isString(d.docId, 250)
              && d.action in ['open', 'view', 'download']));
    }

    match /analyticsEvents/{eventId} {
      allow create: if validEvent(request.resource.data);
      allow read: if isAdmin();
      allow update, delete: if false;
    }

    // ---- analyticsDaily/{date} --------------------------------------------
    // Rollups produced by a trusted backend only.

    match /analyticsDaily/{date} {
      allow read: if isAdmin();
      allow write: if false;
    }

    // ---- channels/{channelId} ---------------------------------------------
    // Public visitors may read ACTIVE channels only (their query filters
    // `active == true`); administrators manage everything.

    function validChannel(d) {
      return d.keys().hasOnly(['name', 'url', 'icon', 'active', 'order', 'createdAt', 'updatedAt'])
        && isString(d.name, 80) && d.name.size() >= 1
        && isString(d.url, 500) && (d.url.matches('^https?://.+'))
        && isString(d.icon, 40)
        && d.active is bool
        && d.order is number;
    }

    match /channels/{channelId} {
      allow read: if isAdmin() || resource.data.active == true;
      allow create, update: if isAdmin() && validChannel(request.resource.data);
      allow delete: if false;
    }

    // ---- alerts/{alertId} --------------------------------------------------
    // JNTUH Alert Radar. Public visitors may read PUBLISHED alerts only, and
    // their query MUST filter `status == "published"` (the rules require it).
    // Administrators manage everything and are the only writers, so the
    // verification metadata (verifiedAt / verifiedBy) can never be set or
    // altered by an unprivileged user.

    function validAlert(d) {
      return d.keys().hasOnly([
          'title', 'summary', 'category', 'sourceName', 'sourceUrl',
          'publishedAt', 'deadlineAt', 'status', 'pinned', 'audience', 'tags',
          'verifiedAt', 'verifiedBy', 'createdBy', 'updatedBy', 'createdAt',
          'updatedAt', 'schemaVersion'
        ])
        && d.keys().hasAll([
          'title', 'summary', 'category', 'sourceUrl', 'status', 'pinned',
          'createdBy', 'updatedBy', 'createdAt', 'updatedAt', 'schemaVersion'
        ])
        && isString(d.title, 200) && d.title.size() >= 3
        && isString(d.summary, 600) && d.summary.size() >= 1
        && d.category in ['exams', 'timetable', 'calendar', 'results',
              'admissions', 'scholarship', 'deadline', 'general']
        && isString(d.sourceName, 80)
        && isString(d.sourceUrl, 500) && d.sourceUrl.matches('^https?://.+')
        && d.status in ['draft', 'published']
        && d.pinned is bool
        && d.schemaVersion is number
        && d.createdAt is timestamp && d.updatedAt is timestamp
        && isString(d.createdBy, 200) && isString(d.updatedBy, 200)
        && (!d.keys().hasAny(['publishedAt']) || d.publishedAt == null
              || d.publishedAt is timestamp)
        && (!d.keys().hasAny(['deadlineAt']) || d.deadlineAt == null
              || d.deadlineAt is timestamp)
        && (!d.keys().hasAny(['verifiedAt']) || d.verifiedAt == null
              || d.verifiedAt is timestamp)
        && (!d.keys().hasAny(['verifiedBy']) || isString(d.verifiedBy, 200))
        // Hardening: a PUBLISHED alert must carry verification metadata -
        // verifiedAt is a real timestamp and verifiedBy a non-empty actor.
        // verifyAlert() is the only writer of these fields; publishing never
        // stamps them (src/lib/alerts.js publishAlert refuses instead).
        && (d.status != 'published'
              || (d.keys().hasAll(['verifiedAt', 'verifiedBy'])
                    && d.verifiedAt is timestamp
                    && isString(d.verifiedBy, 200) && d.verifiedBy.size() >= 1))
        && (!d.keys().hasAny(['audience']) || d.audience is list)
        && (!d.keys().hasAny(['tags']) || d.tags is list);
    }

    match /alerts/{alertId} {
      allow read: if isAdmin() || resource.data.status == 'published';
      allow create, update: if isAdmin() && validAlert(request.resource.data);
      allow delete: if false;
    }

    // ---- ingestItems/{itemId} ---------------------------------------------
    // JNTUH Alert Radar STAGING (Phase 2). These documents are written ONLY by
    // the trusted collector through the Admin SDK, which bypasses these rules.
    // A client may never create an item, because the collector owns the item's
    // identity and every notice-derived field (title, URLs, hashes, source ids
    // and the collector timestamps). The single client mutation permitted is an
    // administrator moving a staged item through the review state machine.

    // The only fields an administrator may change on a staged item. Everything
    // else in the document is immutable from the client side.
    function reviewUpdateFields() {
      return ['reviewState', 'promotedAlertId', 'promotedAt', 'promotedBy'];
    }

    // Promotion metadata is all-or-nothing. A `promoted` item must carry a
    // well-formed alert id, timestamp and actor. Any other state may *keep* a
    // previous promotion's metadata as history, but every present field must
    // still be correctly typed (no dumping a map or a number in `promotedAt`).
    function validPromotion(d) {
      return d.reviewState == 'promoted'
        ? (d.keys().hasAll(['promotedAlertId', 'promotedAt', 'promotedBy'])
            && isString(d.promotedAlertId, 200) && d.promotedAlertId.size() >= 1
            && d.promotedAt is timestamp
            && isString(d.promotedBy, 200) && d.promotedBy.size() >= 1)
        : ((!d.keys().hasAny(['promotedAlertId']) || d.promotedAlertId == null
              || (isString(d.promotedAlertId, 200) && d.promotedAlertId.size() >= 1))
            && (!d.keys().hasAny(['promotedAt']) || d.promotedAt == null
              || d.promotedAt is timestamp)
            && (!d.keys().hasAny(['promotedBy']) || d.promotedBy == null
              || (isString(d.promotedBy, 200) && d.promotedBy.size() >= 1)));
    }

    function validReviewUpdate(d, existing) {
      return d.diff(existing).affectedKeys().hasOnly(reviewUpdateFields())
        && d.keys().hasAll(['reviewState'])
        && d.reviewState in ['new', 'promoted', 'ignored']
        && validPromotion(d);
    }

    match /ingestItems/{itemId} {
      allow read: if isAdmin();
      allow create: if false;   // the collector is the only creator
      allow update: if isAdmin() && validReviewUpdate(request.resource.data, resource.data);
      allow delete: if false;
    }

    // ---- ingestRuns/{runId} -----------------------------------------------
    // One audit document per collector run (status, counters, source summary).
    // Written only by the collector; administrators may read the audit trail.

    match /ingestRuns/{runId} {
      allow read: if isAdmin();
      allow write: if false;
    }

    // ---- ingestSourceHealth/{sourceId} ------------------------------------
    // Rolling per-source health (consecutive failures, last notices, error).
    // Written only by the collector; administrators may read it.

    match /ingestSourceHealth/{sourceId} {
      allow read: if isAdmin();
      allow write: if false;
    }

    // ---- settings/{docId} --------------------------------------------------
    // Public website settings. Only the `public` document is world-readable.

    match /settings/public {
      allow read: if true;
      allow write: if isAdmin();
    }

    // ---- users/{uid} -------------------------------------------------------
    // Optional student profile document (display name, email, timestamps).
    // Authorization NEVER reads from here - the `admin` custom claim is
    // authoritative. These rules let a student maintain only their own display
    // name, and prevent privilege escalation through document fields.

    function validProfileCreate(d) {
      return d.keys().hasOnly(['displayName', 'email', 'createdAt', 'updatedAt'])
        && d.keys().hasAll(['displayName'])
        && isString(d.displayName, 120)
        && (!d.keys().hasAny(['email']) || isString(d.email, 200));
    }

    function validProfileUpdate(d, existing) {
      return d.diff(existing).affectedKeys().hasOnly(['displayName', 'email', 'updatedAt'])
        && isString(d.displayName, 120)
        && (!d.keys().hasAny(['email']) || isString(d.email, 200));
    }

    match /users/{uid} {
      allow read: if (isSignedIn() && request.auth.uid == uid) || isAdmin();
      allow create: if isSignedIn() && request.auth.uid == uid
        && validProfileCreate(request.resource.data);
      allow update: if isSignedIn() && request.auth.uid == uid
        && validProfileUpdate(request.resource.data, resource.data);
      allow delete: if false;
      // Administrators retain full access to every profile.
      allow write: if isAdmin();

      // Personal study data lives only in the owner-scoped subcollections
      // below. Admin claims never open those paths.
      function validAcademicPreferences(d) {
        return d.keys().hasOnly(['yearId', 'semester', 'createdAt', 'updatedAt'])
          && d.keys().hasAll(['yearId', 'semester', 'createdAt', 'updatedAt'])
          && (d.yearId == null || (d.yearId is int && d.yearId >= 1 && d.yearId <= 4))
          && (d.semester == null || d.semester == 1 || d.semester == 2)
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /preferences/{prefId} {
        allow read: if isOwner(uid) && prefId == 'academic';
        allow create: if isOwner(uid)
          && prefId == 'academic'
          && validAcademicPreferences(request.resource.data)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow update: if isOwner(uid)
          && prefId == 'academic'
          && validAcademicPreferences(request.resource.data)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow delete: if isOwner(uid) && prefId == 'academic';
      }

      function validBookmark(d, bookmarkId) {
        return d.keys().hasOnly([
            'fileId', 'title', 'ext', 'path', 'groupId', 'folderId',
            'yearId', 'subject', 'createdAt', 'updatedAt'
          ])
          && d.keys().hasAll(['fileId', 'title', 'createdAt', 'updatedAt'])
          && bookmarkId == d.fileId
          && isResourceId(d.fileId)
          && isNonEmptyString(d.title, 300)
          && optionalString(d, 'ext', 20)
          && optionalString(d, 'path', 500)
          && optionalString(d, 'groupId', 40)
          && optionalResourceId(d, 'folderId')
          && optionalYearId(d)
          && optionalString(d, 'subject', 80)
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /bookmarks/{bookmarkId} {
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && validBookmark(request.resource.data, bookmarkId)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow update: if isOwner(uid)
          && validBookmark(request.resource.data, bookmarkId)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && unchanged(request.resource.data, resource.data, 'fileId')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
      }

      function validNote(d) {
        return d.keys().hasOnly([
            'kind', 'fileId', 'pageNumber', 'title', 'body',
            'yearId', 'subject', 'createdAt', 'updatedAt'
          ])
          && d.keys().hasAll(['kind', 'title', 'body', 'createdAt', 'updatedAt'])
          && d.kind in ['note', 'page-ref']
          && isString(d.title, 200)
          && isString(d.body, 4000)
          && optionalResourceId(d, 'fileId')
          && optionalYearId(d)
          && optionalString(d, 'subject', 80)
          && (
            d.kind == 'note'
              ? (!('pageNumber' in d) || d.pageNumber == null
                  || (d.pageNumber is int && d.pageNumber >= 1 && d.pageNumber <= 5000))
              : (d.pageNumber is int && d.pageNumber >= 1 && d.pageNumber <= 5000
                  && 'fileId' in d && isResourceId(d.fileId))
          )
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /notes/{noteId} {
        // List queries cannot prove per-document id shape, so reads rely on
        // path ownership. Writes still require a safe note id.
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && isSafeDocId(noteId)
          && validNote(request.resource.data)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow update: if isOwner(uid)
          && isSafeDocId(noteId)
          && validNote(request.resource.data)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
      }

      function validExam(d) {
        return d.keys().hasOnly([
            'title', 'subject', 'subjectCode', 'yearId', 'folderId', 'examDate',
            'examTime', 'timeZone', 'startsAt', 'venue', 'notes', 'createdAt',
            'updatedAt'
          ])
          && d.keys().hasAll([
            'title', 'subject', 'examDate', 'examTime', 'timeZone', 'startsAt',
            'createdAt', 'updatedAt'
          ])
          && isNonEmptyString(d.title, 160)
          && isNonEmptyString(d.subject, 80)
          && optionalString(d, 'subjectCode', 40)
          && optionalYearId(d)
          && optionalResourceId(d, 'folderId')
          && d.examDate is string
          && d.examDate.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
          && d.examTime is string
          && d.examTime.matches('^[0-9]{2}:[0-9]{2}$')
          && d.timeZone == 'Asia/Kolkata'
          && d.startsAt is timestamp
          && optionalString(d, 'venue', 120)
          && optionalString(d, 'notes', 500)
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /exams/{examId} {
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && isSafeDocId(examId)
          && validExam(request.resource.data)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow update: if isOwner(uid)
          && isSafeDocId(examId)
          && validExam(request.resource.data)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
      }

      function validProgress(d, progressId) {
        return d.keys().hasOnly([
            'fileId', 'status', 'yearId', 'subject', 'createdAt', 'updatedAt'
          ])
          && d.keys().hasAll(['fileId', 'status', 'createdAt', 'updatedAt'])
          && progressId == d.fileId
          && isResourceId(d.fileId)
          && d.status in ['opened', 'done']
          && optionalYearId(d)
          && optionalString(d, 'subject', 80)
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /progress/{progressId} {
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && validProgress(request.resource.data, progressId)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow update: if isOwner(uid)
          && validProgress(request.resource.data, progressId)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && unchanged(request.resource.data, resource.data, 'fileId')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
      }

      function validPracticeSession(d) {
        return d.keys().hasOnly([
            'mode', 'fileId', 'title', 'yearId', 'subject', 'startedAt',
            'endedAt', 'durationSec', 'plannedDurationSec', 'selfScore',
            'selfScoreMax', 'selfAssessment', 'status', 'createdAt', 'updatedAt'
          ])
          && d.keys().hasAll([
            'mode', 'fileId', 'title', 'startedAt', 'status', 'createdAt', 'updatedAt'
          ])
          && d.mode == 'pdf'
          && isResourceId(d.fileId)
          && isNonEmptyString(d.title, 300)
          && optionalYearId(d)
          && optionalString(d, 'subject', 80)
          && d.startedAt is timestamp
          && (!('endedAt' in d) || d.endedAt == null || d.endedAt is timestamp)
          && (!('durationSec' in d) || d.durationSec == null
              || (d.durationSec is int && d.durationSec >= 0 && d.durationSec <= 86400))
          && (!('plannedDurationSec' in d) || d.plannedDurationSec == null
              || (d.plannedDurationSec is int && d.plannedDurationSec >= 60
                  && d.plannedDurationSec <= 86400))
          && (!('selfScore' in d) || d.selfScore == null
              || (d.selfScore is number && d.selfScore >= 0 && d.selfScore <= 1000))
          && (!('selfScoreMax' in d) || d.selfScoreMax == null
              || (d.selfScoreMax is number && d.selfScoreMax >= 0 && d.selfScoreMax <= 1000))
          && (!('selfAssessment' in d) || d.selfAssessment == null
              || d.selfAssessment in ['incomplete', 'partial', 'completed'])
          && d.status in ['in-progress', 'completed', 'abandoned']
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /practiceSessions/{sessionId} {
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && isSafeDocId(sessionId)
          && validPracticeSession(request.resource.data)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt');
        allow update: if isOwner(uid)
          && isSafeDocId(sessionId)
          && validPracticeSession(request.resource.data)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && unchanged(request.resource.data, resource.data, 'fileId')
          && unchanged(request.resource.data, resource.data, 'mode')
          && unchanged(request.resource.data, resource.data, 'startedAt')
          && (resource.data.status == 'in-progress'
              || request.resource.data.status == resource.data.status)
          && isCreateTimestamp(request.resource.data, 'updatedAt');
      }

      function validActivity(d, activityId) {
        return d.keys().hasOnly([
            'fileId', 'title', 'action', 'groupId', 'folderId',
            'yearId', 'subject', 'viewedAt', 'createdAt', 'updatedAt'
          ])
          && d.keys().hasAll([
            'fileId', 'title', 'action', 'viewedAt', 'createdAt', 'updatedAt'
          ])
          && activityId == d.fileId
          && isResourceId(d.fileId)
          && isNonEmptyString(d.title, 300)
          && d.action in ['view', 'open', 'download']
          && optionalString(d, 'groupId', 40)
          && optionalResourceId(d, 'folderId')
          && optionalYearId(d)
          && optionalString(d, 'subject', 80)
          && d.viewedAt is timestamp
          && d.createdAt is timestamp
          && d.updatedAt is timestamp;
      }

      match /activity/{activityId} {
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && validActivity(request.resource.data, activityId)
          && isCreateTimestamp(request.resource.data, 'createdAt')
          && isCreateTimestamp(request.resource.data, 'updatedAt')
          && isCreateTimestamp(request.resource.data, 'viewedAt');
        allow update: if isOwner(uid)
          && validActivity(request.resource.data, activityId)
          && unchanged(request.resource.data, resource.data, 'createdAt')
          && unchanged(request.resource.data, resource.data, 'fileId')
          && isCreateTimestamp(request.resource.data, 'updatedAt')
          && isCreateTimestamp(request.resource.data, 'viewedAt');
      }
    }

    // Everything else is denied by default.
  }
}
```
