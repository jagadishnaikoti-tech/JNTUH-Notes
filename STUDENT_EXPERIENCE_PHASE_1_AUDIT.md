# Student Experience 2.0 — Phase 1 Architecture Audit (Read Only)

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**Objective:** Audit the existing React + Firebase application before adding My Learning Dashboard, Exam Countdown, PYQ Practice Arena, and Bookmarks / Personal Notes  
**Mode:** READ ONLY — no source, package, Firebase, auth, rules, commit, push, or deploy changes  
**Selected features:** My Learning Dashboard · Exam Countdown · PYQ Practice Arena · Bookmarks and Personal Notes

---

## Verdict

### **READY FOR IMPLEMENTATION**

The public site already has student Firebase Auth, a protected `/account` route, a crawled resource catalog keyed by Google Drive `fileId` / `folderId`, and a reusable PDF preview modal. None of the four selected features exist today. They can be added as authenticated student surfaces without changing Drive URLs, Firebase config, or admin claim checks.

Implementation is blocked on **security-rule work in a later phase**, not on missing architecture:

- Repository `firestore.rules` currently lets a signed-in student **read** only `users/{uid}` and lets only `isAdmin()` **write** that document. Client profile helpers (`ensureUserProfile`, `updateUserProfile`) are best-effort and cannot be the store for bookmarks, notes, exams, progress, or PYQ history until rules are extended.
- `docs/AUTH.md` describes student self-write profile rules that are **not** present in the current rules file. Treat the repository rules as the source of truth until production is verified at deploy time.
- Existing PYQs are Drive PDFs/documents. There is **no** structured question bank, **no** machine-readable answer key, and **no** marking scheme. Interactive MCQ scoring must wait for manual content structuring. Do not invent answers.

Uncommitted campaign reports and screenshots were left untouched. `src/` is clean at `862adf8`.

---

## 1. Existing architecture

### 1.1 Application shape

| Piece | Current state |
| --- | --- |
| Stack | React 18 + Vite 5 SPA, `react-router-dom` v6, Lucide icons |
| Hosting | Static Vercel app (`vercel.json` SPA rewrite to `/index.html`) |
| Study files | **Not** in Firebase Storage. Catalog is `src/data/resources.json` (821 files, 121 nested folders, 5.59 GB reported). Original public Google Drive URLs are preserved. |
| Firebase | Lazy client bootstrap in `src/lib/firebase.js`. Auth, Firestore, and Analytics SDKs load on demand. Public visitors who never sign in or trigger analytics never need those chunks until an action requires them. |
| Packages | Runtime: `firebase`, `lucide-react`, `react`, `react-dom`, `react-router-dom`. No date library, no state library, no UI kit. |

### 1.2 Public routing

`src/App.jsx` mounts student `AuthProvider` around every route, then:

| Path | Page | Auth |
| --- | --- | --- |
| `/` | Home | Public |
| `/years`, `/year/:yearId` | Year select / subjects | Public |
| `/subject/:groupId/:folderId` | Subject `FileTree` + `DocumentCard` | Public |
| `/search` | Search | Public |
| `/questions/:category` | Guaranteed / short question sets | Public |
| `/code` | Learn Code | Public |
| `/signin`, `/signup`, `/forgot-password` | Student auth | Public |
| `/account` | Student account | `ProtectedRoute` |
| `/privacy-policy`, `/terms-and-conditions`, `/sitemaps` | Legal / map | Public |
| `/admin/*` | Lazy `AdminApp` | Separate admin provider + `admin` custom claim |

Navigation lives in `Sidebar.jsx` (years, subjects, Learn Code, Search) and `Header.jsx` (search, theme, `AuthNav`). There is no dashboard, exams, bookmarks, notes, or practice route.

Alert Radar pages exist in source (`AlertRadar.jsx`, `AlertDetail.jsx`) but are **not mounted** in `App.jsx`. Current `firestore.rules` also has **no** `alerts` match block, so unpublished/public alert reads would be denied by the default deny. Exam countdown must not depend on Alert Radar.

SEO / breadcrumbs are derived from `src/lib/meta.js` + `src/lib/seo.js`. New private student routes need `noindex` descriptors and prerender entries in `scripts/gen-seo.mjs`. `public/robots.txt` currently disallows only `/admin`.

### 1.3 Resource, subject, and year model

`src/data/site.js` `YEARS` is the academic map:

- Year ids `1–4` with names `1st Year` … `4th Year`
- Subject `{ label, folderId }`
- Optional extras: year-level `Important Questions` and, for years 1–2 only, `R22 Previous Question Papers`
- Year 3 has empty extras. Year 4 has an empty Important Questions folder and **no** previous-papers extra. Some 3rd/4th year PYQs live inside subject folders instead.

There is **no semester field** on subjects, files, or profiles. Syllabus folders contain `1-1` / `1-2` style paths under R18, but the R22 year catalog is year-scoped, not semester-scoped.

File node shape (from the crawl):

```
{ type: "file", title, fileId, url, downloadUrl, path, ext, bytes }
```

Stable identifiers:

- Resource file: Drive `fileId`
- Subject / extra folder: `folderId`
- Year group: `year1` … `year4`
- Search record id: `file:${fileId}`
- Question-set id: `${category}:${yearId}:${normalizedTitle}` (listing identity; the underlying resource is still `fileId`)

`BEFA` is shared across year 2 and year 3 with the same `folderId`. Search de-duplicates files by `fileId`. Bookmarks and notes should key on `fileId`, and store year/subject as context snapshots.

### 1.4 PDF surfaces to extend

| Surface | File | Actions |
| --- | --- | --- |
| Subject cards | `DocumentCard.jsx` via `FileTree.jsx` | Preview, Open, gated Download |
| Search results | `SearchPage.jsx` | Preview, Open, gated Download |
| Question sets | `QuestionsPage.jsx` | Preview, Open, gated Download |
| Preview modal | `PdfViewer.jsx` | iframe `https://drive.google.com/file/d/{fileId}/preview`, Open, gated Download |

`PdfViewer` cannot read the current PDF page. The Drive preview iframe is cross-origin. Page references must be **student-entered**, not scraped from the viewer.

Download remains a UX gate (`AuthDownloadLink` + `useAuth` + `?next=`). Preview and Open stay public. Personal features should follow the same pattern: browsing stays public; saving personal data requires sign-in.

---

## 2. Existing reusable components

| Component / module | Reuse for Student Experience 2.0 |
| --- | --- |
| `AuthProvider` / `useAuth` | Session, `isAuthenticated`, `profile`, display name |
| `ProtectedRoute` + `safeNext` | Gate `/dashboard`, `/exams`, `/bookmarks`, `/notes`, `/practice` |
| `AuthNav` | Add signed-in links to dashboard / saved items |
| `AuthForm` / `auth.css` | Forms for profile year, exam CRUD, note editor |
| `ToastContext` | Save / delete confirmations |
| `PdfViewer` | Keep preview; add Save / Add note / Add page ref for signed-in students |
| `DocumentCard`, Search row, `QuestionSetRow` | Bookmark toggle and “open note” affordances |
| `YEARS`, `getYear`, `getResourceByFolderId` | Dashboard subject lists without a new catalog |
| `FILE_RECORDS` / `getResource` | Resolve a saved `fileId` back to title, path, and Drive URLs |
| `QUESTION` year filters / chips | Practice paper picker UI pattern |
| `global.css` tokens and breakpoints (`640px`, `900px`, `1023.98px`) | Mobile layouts |
| `ThemeToggle`, `ln:theme` | Keep existing theme behaviour |
| Admin stack (`AdminAuthProvider`, `RequireAdmin`, `isAdmin()`) | Leave isolated; do not reuse student pages inside `/admin` |

Do **not** reuse:

- Anonymous `analyticsEvents` as a personal history store. Students cannot read that collection, and events are not tied to `uid`.
- Alert Radar / JNTUH timetable notices as the student’s exam list. Those notices are unofficial, admin-verified, and currently unrouted.
- Drive URLs as the only bookmark key. URLs can be reconstructed from `fileId`.

---

## 3. Current authentication and database architecture

### 3.1 Student authentication

- Identity: Firebase Auth email/password **and** Google (`src/lib/userAuth.js`).
- Session observer: `observeStudentAuth` → `AuthContext` statuses `loading | signed-in | signed-out | unconfigured`.
- Profile load: `loadUserProfile(uid)` after sign-in. Failure falls back to Auth display name/email.
- Sign-up / Google sign-in call `ensureUserProfile` (best-effort).
- Account page currently edits **display name only**. No year, semester, bookmarks, or notes.
- `ProtectedRoute` is a UX guard. Firestore rules are the real boundary.
- Post-login return uses `?next=` validated by `safeNext()`.

Creating an account grants **no** admin rights. Admin access is the Auth custom claim `admin == true`, set out-of-band (`scripts/set-admin.mjs`).

### 3.2 Admin isolation

- `/admin/*` is lazy-loaded and uses `AdminAuthProvider` + `RequireAdmin`.
- Admin and student flows share the same Firebase app/`getAuth()` instance, but authorization is claim-based.
- A normal student session must continue to be rejected by `RequireAdmin`.
- Student personal collections must never be readable or writable just because a client hides a button.

### 3.3 Firestore collections in current rules

| Collection | Client read | Client write |
| --- | --- | --- |
| `analyticsEvents/{id}` | Admin only | Validated anonymous create; no update/delete |
| `analyticsDaily/{date}` | Admin only | Denied |
| `channels/{id}` | Admin or `active == true` | Admin |
| `settings/public` | Public | Admin |
| `users/{uid}` | Signed-in owner only | **Admin only** |
| Anything else | Denied | Denied |

`firestore.indexes.json` is empty (`indexes: []`).

### 3.4 Existing student profile document

Documented / written by `src/lib/userProfile.js`:

```
users/{uid}
  displayName : string
  email       : string
  createdAt   : timestamp
  updatedAt   : timestamp
```

Missing today: `yearId`, `semester`, study preferences, bookmarks, notes, exams, progress, practice history.

Because current rules deny owner writes, even display-name mirroring to Firestore can fail silently. Account UI still works from Firebase Auth `displayName`. Any new personal data **requires a rules change in implementation**, plus field whitelists.

### 3.5 What can be reused vs what must be added

**Reuse:** Firebase project, lazy SDK loaders, student Auth, `uid`, `ProtectedRoute`, resource `fileId` catalog, PDF preview, year/subject navigation, toast/theme/layout.

**Add:** owner-writable Firestore subcollections, profile academic fields, student routes/nav, bookmark/note/exam/practice UI, privacy copy, indexes, and rules.

**Do not change in early implementation unless required:** Drive URLs, `resources.json` contents, Firebase web config, admin claim model, download-gate behaviour, public Preview/Open.

---

## 4. Feature-by-feature implementation plan

### 4.1 My Learning Dashboard

**Current gaps**

- No year/semester on the student profile.
- No recently viewed tracking for signed-in students.
- No progress model (opened / in progress / completed).
- No dashboard route.

**Recommended dashboard (`/dashboard`, protected, noindex)**

1. Greeting + academic context (`yearId`, optional `semester`) with an edit control.
2. Exam countdown strip (next 1–3 upcoming student exams).
3. Continue studying: recently viewed resources (signed-in writes only).
4. Saved PDFs shortcut.
5. Personal notes shortcut.
6. Year subject grid from `YEARS`, filtered to the student’s selected year, with existing `/subject/year{n}/{folderId}` links.
7. Practice history teaser once PYQ sessions exist.

If year is unset, show the full year picker and keep the rest of the dashboard usable.

**Recently viewed**

Write only when `isAuthenticated`. Record preview / open / download. Cap at 30 documents per student. Resolve display fields from the local catalog by `fileId`; store a title snapshot for deleted/missing catalog entries.

**Progress**

There is no existing progress. Start with a private per-resource status: `unseen` (implicit), `opened`, `done`. Do not invent marks, attendance, or university results. Dashboard progress = counts of saved / opened / done items for the selected year.

### 4.2 Exam Countdown

**Current gaps**

- No examination dates in `site.js`, `resources.json`, or student profiles.
- JNTUH Examinations Portal is only an Alert Radar source reference. Alert Radar is not a live public route, and current rules do not expose `alerts`.
- Official timetables are external documents, not structured app data.

**Recommendation**

Students create their own exam schedule. Do not scrape JNTUH and do not auto-import notice PDFs.

Required CRUD (owner only):

- Create exam: title, subject label, optional `yearId` / `folderId`, date, optional time, optional notes
- Read upcoming + past lists
- Update
- Delete

**Date / timezone**

- Store `examDate` as `YYYY-MM-DD` (calendar date).
- Store optional `examTime` as `HH:mm`.
- Store `timeZone` as `Asia/Kolkata`.
- Compute countdown in that zone with `Intl`, not by parsing a naked local `Date` string.
- Display: Today / Tomorrow / `N` days, plus the formatted date. Past exams move to a history list rather than showing a negative countdown as “upcoming”.

Upcoming display belongs on `/exams` and as a compact dashboard card.

### 4.3 Bookmarks and Personal Notes

**Saved PDFs**

- Identifier: `fileId`
- Snapshot: `title`, `ext`, `path`, `groupId`, `folderId`, `yearId`, `subject`
- Reconstruct preview/open/download from the catalog when the file still exists
- Toggle from DocumentCard, Search, Questions, and PdfViewer
- Guests who tap Save go to `/signin?next=…`

**Personal notes**

- Private to `users/{uid}/notes/{noteId}`
- Optional link to `fileId` and optional `pageNumber`
- Body is student-authored text, length-capped
- Never stored in a public or admin-readable collection

**Important page references**

- Drive preview cannot report the current page.
- Student enters page number + short label.
- Store as note documents with `kind: "page-ref"` or a dedicated `pageRefs` field on the bookmark. Prefer note documents so one PDF can have many page refs.

**Privacy**

All personal notes must be readable and writable only by the owner. Admin claim must **not** grant note access. Analytics must not copy note bodies.

### 4.4 PYQ Practice Arena

**Existing previous-year content**

Title/folder scan of the 821-file catalog found **25** previous/PYQ-style files:

| Year | Dedicated PYQ folder | PYQ-like files found |
| --- | --- | --- |
| 1st | Yes — `R22 Previous Question Papers` (9 files) | 10 including one sample paper in `M1 M2` |
| 2nd | Yes — `R22 Previous Question Papers` (5 files) | 6 including `DS MODEL Question Papers.rtf` |
| 3rd | No year-level folder | 6 papers inside subject folders (DevOps, IRS, CN, DA, ML) |
| 4th | No year-level folder | 3 papers inside OB, ED, DS |

Question-set index (`src/data/questions.js`) currently classifies **25 guaranteed** sets and **1 short** set. That classifier **excludes** previous/model/sample papers. Those sets are also Drive files, not structured items.

**Answers / marking schemes / MCQ**

- **0** files with `mcq` or `objective` in the title.
- 8 files match answer/key/marking/solution wording. They are not a usable key set:
  - R18 WASA answer DOCX files and an STM long-answer PDF in the syllabus group
  - `1 Mark Answers r22` and `1 Mark Answers CAEG (R22)` with empty extension
  - `IMPQ STM long answer quesitions.pdf`
- None of these are structured JSON/CSV question banks.
- Interactive MCQ UI does **not** exist. Search tags mention `mcq` only as a keyword alias for short-question files.

**Do not invent answers or marking schemes.**

**Recommended architecture — two modes**

**Mode A — PDF practice (implementable with current content)**  
Use real PYQ `fileId`s. Session has a timer, paper navigation (open/preview existing PDF), self-marked completion, optional self-reported score the student types after checking the paper themselves, and private history. The app does not grade the paper.

**Mode B — Interactive bank (blocked on content)**  
Reusable engine for sessions, timer, question navigation, answer selection, marks calculation, result summary, and history. Ship the engine only after a manually authored bank exists. Until then the practice home should list available PDFs and explain that auto-scored practice is not available for unstructured papers.

**Content that needs manual structuring before Mode B**

- Every existing PYQ PDF/RTF listed above
- Guaranteed / short / important question PDFs if they are later used as practice items
- Any 1-mark answer documents, after a human checks them against the source paper
- Official marking schemes, which are **not** in the catalog

External `https://jntuhiq.com/` remains an outbound link, not an in-app question bank.

---

## 5. Proposed Firestore data structures

Keep the profile document small. Put lists in owner subcollections so rules stay path-based (`request.auth.uid == uid`).

### 5.1 Profile

```
users/{uid}
  displayName, email, createdAt, updatedAt     // existing
  yearId        : 1 | 2 | 3 | 4 | null
  semester      : 1 | 2 | null                 // optional; catalog is year-based
  timeZone      : "Asia/Kolkata"
```

Students may update only whitelisted preference fields. They must not write `role`, `admin`, or analytics fields.

### 5.2 Saved PDFs

```
users/{uid}/bookmarks/{fileId}
  fileId, title, ext, path
  groupId, folderId, yearId, subject
  createdAt, updatedAt
```

Document id = `fileId` makes save/unsave idempotent.

### 5.3 Personal notes and page refs

```
users/{uid}/notes/{noteId}
  kind          : "note" | "page-ref"
  fileId        : string | null
  pageNumber    : number | null
  title         : string
  body          : string          // capped, e.g. 4000 chars
  yearId, subject
  createdAt, updatedAt
```

### 5.4 Exam timetable

```
users/{uid}/exams/{examId}
  title, subject
  yearId, folderId                // optional catalog links
  examDate        : "YYYY-MM-DD"
  examTime        : "HH:mm" | null
  timeZone        : "Asia/Kolkata"
  notes           : string        // short, private
  createdAt, updatedAt
```

### 5.5 Study progress / recently viewed

```
users/{uid}/recent/{fileId}
  fileId, title, action ("view"|"open"|"download")
  groupId, folderId, yearId, subject
  viewedAt

users/{uid}/progress/{fileId}
  fileId, status ("opened"|"done")
  yearId, subject
  updatedAt
```

Cap `recent` in the client (keep newest 30). Do not write recent/progress for signed-out visitors.

### 5.6 PYQ attempts

Mode A (PDF session):

```
users/{uid}/practiceSessions/{sessionId}
  mode            : "pdf"
  fileId, title, yearId, subject
  startedAt, endedAt
  durationSec
  selfScore       : number | null     // student-entered only
  selfScoreMax    : number | null
  status          : "in-progress" | "completed" | "abandoned"
```

Mode B (only after a real bank exists):

```
practiceBanks/{bankId}                // admin-published structured content, later
  fileId, title, yearId, subject
  questions: [{ id, prompt, choices?, marks }]
  // answers/marking live in a separate admin-only document or server-side key
  // never ship answer keys in a world-readable client bundle

users/{uid}/practiceSessions/{sessionId}
  mode            : "interactive"
  bankId
  answers         : { [questionId]: studentAnswer }
  score, maxScore                     // computed from a trusted key, later
  startedAt, endedAt, durationSec
```

Until Mode B content exists, do not create `practiceBanks` and do not put answer keys in `resources.json`.

---

## 6. Security and permission requirements

### 6.1 Required rule outcomes

| Data | Read | Write |
| --- | --- | --- |
| Student profile | Owner | Owner, whitelist fields only |
| Saved PDFs | Owner | Owner |
| Personal notes / page refs | **Owner only** | Owner only |
| Exam timetable | Owner | Owner |
| Recent / progress | Owner | Owner |
| PYQ attempts / results | Owner | Owner |
| `analyticsEvents`, `analyticsDaily`, `channels`, `settings` | Unchanged | Unchanged |
| Admin area | Unchanged claim check | Unchanged |

Students must not:

- Read or write another student’s `users/{otherUid}/…`
- List `users`
- Modify admin collections
- Escalate privileges through profile fields

Administrators must not gain note access through `isAdmin()`. Admin isolation stays claim-based for analytics/channels/settings only.

### 6.2 Ownership validation

Use path uid, never a client-supplied `uid` field:

```
match /users/{uid} {
  allow read: if isSignedIn() && request.auth.uid == uid;
  allow create, update: if isSignedIn() && request.auth.uid == uid && validProfile…;
  allow delete: if false;

  match /bookmarks/{fileId} { allow read, write: if owner(uid) && validBookmark(); }
  match /notes/{noteId}     { allow read, write: if owner(uid) && validNote(); }
  match /exams/{examId}     { allow read, write: if owner(uid) && validExam(); }
  match /recent/{fileId}    { allow read, write: if owner(uid) && validRecent(); }
  match /progress/{fileId}  { allow read, write: if owner(uid) && validProgress(); }
  match /practiceSessions/{sessionId} { allow read, write: if owner(uid) && validSession(); }
}
```

Rules must also:

- Enforce string/number size limits
- Reject unknown keys (`keys().hasOnly([...])`)
- Keep `createdAt` immutable after create
- Deny student deletes of the parent `users/{uid}` profile unless a later account-deletion flow is designed

### 6.3 Existing restrictions that must be addressed in implementation

1. **`users/{uid}` writes are admin-only** in current `firestore.rules`. Student profile preference updates will fail until owner create/update rules are restored with a whitelist.
2. **No subcollection rules exist.** Default deny will block bookmarks, notes, exams, progress, and attempts.
3. **`docs/AUTH.md` is ahead of the rules file.** Implementation must update the rules file and then deploy; this audit does not deploy.
4. **Profile helper writes are best-effort.** Personal feature writes should surface errors; silent failure is acceptable only for optional profile bootstrap.
5. **Privacy policy is incomplete for this feature set.** It currently describes display name / Auth data and says Firestore holds per-user display names. Notes, bookmarks, exams, and practice history are personal data and need policy + retention copy.
6. **Indexes file is empty.** Owner queries that filter + order (notes by `fileId` + `updatedAt`, exams by `examDate`, sessions by `endedAt`) need composite indexes before production use. Simple owner collection reads can be sorted client-side at small scale, matching the existing channels/alerts pattern.
7. **Alert Radar rules/docs drift** is out of scope, but countdown must not read `alerts`.

This audit does **not** modify rules.

---

## 7. Exact files expected to change

Implementation later; listed here so Phase 2+ can stay bounded.

### New files (expected)

- `src/pages/Dashboard.jsx`
- `src/pages/BookmarksPage.jsx`
- `src/pages/NotesPage.jsx`
- `src/pages/ExamsPage.jsx`
- `src/pages/PracticePage.jsx`
- `src/pages/PracticeSessionPage.jsx`
- `src/lib/studentData.js` (or split: `bookmarks.js`, `notes.js`, `exams.js`, `progress.js`, `practice.js`)
- `src/lib/pyqCatalog.js` (derive PYQ papers from existing resources; no invented Q&A)
- `src/components/BookmarkButton.jsx`
- `src/components/NoteEditor.jsx`
- `src/components/ExamCountdown.jsx`
- `src/styles/student.css` (or additions to `global.css`)
- Later, only after manual authoring: `src/data/practiceBanks/` **without** answer keys in the public bundle

### Existing files expected to change

- `src/App.jsx` — protected student routes
- `src/components/Sidebar.jsx`, `src/components/Header.jsx`, `src/components/AuthNav.jsx` — signed-in entry points
- `src/pages/Account.jsx` — year/semester preferences
- `src/lib/userProfile.js` — whitelist academic fields
- `src/context/AuthContext.jsx` — expose updated profile fields if needed
- `src/components/DocumentCard.jsx`, `src/pages/SearchPage.jsx`, `src/pages/QuestionsPage.jsx`, `src/components/PdfViewer.jsx` — save / note actions
- `src/lib/meta.js`, `src/lib/seo.js`, `scripts/gen-seo.mjs`, `public/robots.txt` — noindex private routes
- `src/pages/PrivacyPolicy.jsx`, `src/pages/TermsConditions.jsx` — personal data copy
- `src/pages/SiteMap.jsx` — only if private routes are listed; prefer omitting them
- `firestore.rules`, `firestore.indexes.json` — **implementation phase only**
- `docs/AUTH.md` — align documented profile/personal-data rules with the new model

### Files that should stay unchanged unless a later phase proves otherwise

- `src/data/resources.json` and all Drive URLs
- `src/lib/firebase.js` config loading
- `src/lib/userAuth.js` sign-in / Google linking (call existing APIs)
- `src/lib/adminAuth.js`, admin pages, `AdminAuthProvider`
- `src/components/AuthDownloadLink.jsx` download UX gate
- `package.json` — no new packages required; dates can use `Intl` + `Date`

---

## 8. Implementation dependencies

1. **Firestore rules + indexes** must land before any personal write path is considered done. UI can be built behind the existing auth gate, but QA against production-like rules is mandatory.
2. **Student sign-in** already exists. New pages reuse `ProtectedRoute` and `?next=`.
3. **Profile academic fields** unlock dashboard filtering; dashboard must still work if year is empty.
4. **Catalog resolvers** (`fileId` → file record) are required for bookmarks/recent/practice lists.
5. **Privacy copy** should ship with the first personal-data write, not after.
6. **PYQ Mode A** depends only on the existing PDF catalog + preview.
7. **PYQ Mode B** depends on a separate manual content project: extract questions, choices, and marks from source papers, then review. That work is not part of the app architecture phase and must not be faked.
8. **Two student test accounts** are required to prove note isolation. Authenticated E2E was previously blocked for lack of credentials; this campaign needs those accounts or equivalent emulator users.
9. **Admin isolation regression** needs an admin claim account or emulator claim. Do not use production admin casually.
10. Verify **deployed** production rules at implementation time. This audit inspected the repository files only.

No package install is required for the recommended design.

---

## 9. Testing strategy

### 9.1 Auth and access

- Guest opens `/dashboard`, `/exams`, `/bookmarks`, `/notes`, `/practice` → `/signin?next=…`
- After sign-in, student returns to the original private path
- Signed-in student can open each new page
- Signed-out Preview/Open still work
- Download gate remains unchanged
- Student session cannot open `/admin/dashboard`

### 9.2 Ownership / rules

- Student A cannot read or write Student B notes, bookmarks, exams, progress, or attempts
- Student cannot write `channels`, `settings/public`, `analyticsDaily`, or another `users/{uid}`
- Student cannot set `admin` / `role` on their profile
- Note bodies never appear in `analyticsEvents`
- Admin analytics reads still work; admin is denied note reads

### 9.3 Feature checks

- Dashboard shows selected year subjects, recent items, next exam, saved PDFs
- Bookmark toggle persists across reload
- Note CRUD; page ref stores a typed page number
- Exam CRUD; countdown uses `Asia/Kolkata`; past exams leave the upcoming list
- Practice Mode A: pick a real PYQ PDF, run timer, complete session, see history
- Practice Mode B remains unavailable or empty until a real bank exists
- Missing catalog `fileId` shows a snapshot title and a safe empty state

### 9.4 UI / performance / regression

- Mobile 360–430px and desktop: no overflow, usable tap targets, sidebar still works
- Light and dark theme on new pages
- Loading, empty, and error states for each Firestore list
- Existing routes `/`, `/year/1–4`, a subject page, `/search`, `/questions/guaranteed`, `/signin`, `/account` still work
- `npm run build` succeeds
- No Drive URL changes in diff

### 9.5 Out of scope for a first QA pass

- Claiming official JNTUH timetable accuracy
- Auto-grading PDF papers
- OCR of PYQs
- Cross-device conflict resolution beyond last-write-wins Firestore updates

---

## 10. Recommended implementation sequence

1. **Rules, indexes, and profile whitelist**  
   Owner access for `users/{uid}` and personal subcollections. Restore student profile writes. Keep admin collections unchanged.

2. **Data helpers + auth gating**  
   `studentData` modules, `ProtectedRoute` pages, error/empty/loading states.

3. **Bookmarks and personal notes**  
   Highest reuse of existing PDF surfaces. Unlocks dashboard shortcuts.

4. **Recently viewed + progress + dashboard**  
   Needs profile year plus bookmark/note counts.

5. **Exam countdown CRUD**  
   Independent student schedule; dashboard strip after list/create works.

6. **PYQ Practice Arena Mode A**  
   PDF sessions, timer, history. No generated answers.

7. **Privacy / SEO / nav polish and full regression**

8. **PYQ Mode B only after manual structuring**  
   Separate content milestone. Do not block steps 1–7 on it.

Keep each step free of Drive URL, Firebase config, and admin-auth changes.

---

## Appendix A — Route and nav recommendation

| Route | Purpose |
| --- | --- |
| `/dashboard` | My Learning Dashboard |
| `/bookmarks` | Saved PDFs |
| `/notes` | Personal notes and page refs |
| `/exams` | Exam countdown CRUD |
| `/practice` | PYQ paper list + history |
| `/practice/:fileId` | Timed PDF practice session |

Signed-in `AuthNav` / sidebar “Study” group should link these. Guests keep the current public catalog.

## Appendix B — Performance notes

| Concern | Recommendation |
| --- | --- |
| Reads | Dashboard: 1 profile + capped recent + upcoming exams + bookmark/note counts. Avoid loading the full 821-file catalog from Firestore; it is already local JSON. |
| Writes | Debounce recent views. Bookmark toggle is one write. Note autosave should be explicit Save or a long debounce. |
| Duplication | Store display snapshots, not Drive file bytes or full URLs as source of truth. |
| Pagination | Notes, bookmarks, and practice history: 20 per page after the first screen. |
| Indexes | Add only the queries the UI actually runs. |
| Offline | First version: explicit loading/error. Optional Firestore persistence later; do not add a package for it. |
| Mobile | Reuse app shell; stack dashboard cards; keep forms single-column under 640px. |
| Bundle | Keep student Firestore helpers out of the first public paint where practical; load them after sign-in, matching current lazy Firebase style. |

## Appendix C — Audit constraints honoured

- Source files were not edited
- Firestore rules were not modified
- Firebase configuration was not changed
- No packages installed
- Authentication was not changed
- Nothing committed, pushed, or deployed
- Existing untracked reports/screenshots preserved

---

READY FOR IMPLEMENTATION
