# Student Experience 2.0 — Phase 4 Bookmarks and Personal Notes

**Project:** JNTUH Notes  
**Date:** 2026-12-19  
**References:** `STUDENT_EXPERIENCE_PHASE_1_AUDIT.md`, `STUDENT_EXPERIENCE_PHASE_2_REPORT.md`, `STUDENT_EXPERIENCE_PHASE_3_REPORT.md`  
**Scope:** PDF bookmarks, dashboard Saved PDFs, and a protected personal notes page  
**Out of scope:** Exam planner UI, automatic Drive page detection, auth providers, Firebase project config, admin collections, rules deploy, commit, push, deploy

---

## Verdict

### **IMPLEMENTATION COMPLETE WITH ISSUES**

Bookmarking, Saved PDFs, and personal notes are implemented on the existing student services and owner collections. Production build, whitespace check, and emulator rule tests passed. Signed-in bookmark and notes flows could not be exercised in the browser because this session had no student credentials, and the Phase 2/3 Firestore rules are still undeployed. Until those rules are published, live signed-in reads and writes against production Firebase will be denied.

---

## 1. Implementation summary

Students can save or remove a PDF from subject cards, search results, question rows, and the existing preview dialog. Guests who click **Save PDF** are sent to `/signin?next=…`, matching the download gate. Signed-in cards share one bookmark load through `BookmarksProvider`, so the same file shows **Saved** or **Save PDF** consistently.

The dashboard Saved PDFs section now lists real bookmark documents. Each row shows title, subject, year when the catalog has it, and the saved date. Preview reuses `PdfViewer`. Open subject uses the existing `/subject/:groupId/:folderId` route. Missing catalog files stay listed, explain that the PDF is no longer in the catalog, and can still be removed.

`/notes` is a protected personal notes page linked from the dashboard, sidebar, account menu, and Account page. Students can create, edit, search, and delete notes after confirmation. A note may optionally point at a catalog PDF and a manually entered page number. The Drive iframe is not asked for the current page.

Preview, Open, and download authentication were left in place. Firestore rules were not changed in this phase.

---

## 2. Features completed

### Feature A — PDF bookmarks

- **Save PDF** is on subject `DocumentCard` rows, including nested folders through `FileTree`.
- Search result rows and questions rows include the same control.
- The preview toolbar includes **Save PDF** beside the existing Open and Download actions.
- Bookmarks use the catalog `fileId` as the document id.
- `saveBookmark` reads the existing document first and returns it if the file is already saved, so a second save cannot create a duplicate.
- Signed-in state shows **Saved** with `aria-pressed`. Clicking it removes the bookmark.
- Guests never write. They are linked to sign-in with the current path preserved.

### Feature B — My Saved PDFs

- `/dashboard` loads bookmarks through `listBookmarks()`.
- Rows show PDF title, subject, year when available, and saved date in `Asia/Kolkata`.
- **Preview** opens the existing viewer when the catalog file still exists.
- **Open subject** uses the catalog route when `groupId` and `folderId` still resolve.
- Unavailable files show a missing-catalog message and remain removable.
- The section uses the dashboard loading, empty, and page-level error states.
- Remove updates both the dashboard list and the shared saved-id set.

### Feature C — Personal notes

- `/notes` is behind `ProtectedRoute`. Guests are redirected to `/signin?next=%2Fnotes`.
- Students can create a note with a required title and optional body.
- Existing notes can be edited and cancelled.
- Delete asks for confirmation before removing the note.
- A note can optionally link a catalog PDF via search.
- Page number is optional, manual, and enabled only after a PDF is linked.
- Notes can be filtered by title, body, subject, or file id.
- Loading, empty, no-match, and error states are included.
- Linked PDFs that left the catalog show a missing-resource message.

### Navigation and SEO

- Signed-in sidebar, header account menu, sidebar account block, and Account page link to `/notes`.
- `/notes` is `noindex`, prerendered for refresh, excluded from the sitemap, and disallowed in `robots.txt`.

---

## 3. Files created or modified

### Created in Phase 4

- `src/components/BookmarkButton.jsx`
- `src/context/BookmarksContext.jsx`
- `src/pages/Notes.jsx`
- `STUDENT_EXPERIENCE_PHASE_4_REPORT.md`

### Modified in Phase 4

- `src/lib/studentBookmarks.js` — newest-first list; duplicate save returns the existing document
- `src/lib/studentNotes.js` — required title; page-number validation; page number requires a linked file
- `src/lib/studentCatalog.js` — `bookmarkInputFromResource`, `searchCatalogFiles`
- `src/lib/studentData.js` — catalog helper exports
- `src/components/DocumentCard.jsx`, `src/components/FileTree.jsx`, `src/pages/SubjectPage.jsx`
- `src/pages/SearchPage.jsx`, `src/pages/QuestionsPage.jsx`, `src/components/PdfViewer.jsx`
- `src/pages/Dashboard.jsx` — Saved PDFs rows, preview, remove, notes shortcut
- `src/App.jsx` — `BookmarksProvider` and protected `/notes`
- `src/components/Sidebar.jsx`, `src/components/AuthNav.jsx`, `src/pages/Account.jsx`
- `src/lib/meta.js`, `src/lib/seo.js`, `scripts/gen-seo.mjs`, `public/robots.txt`
- `src/styles/student.css` — saved button, notes form, stacked actions, search/question wrap
- `scripts/test-student-data-rules.mjs` — bookmark/note list isolation and page-number `0` rejection

### Unchanged in Phase 4

- `firestore.rules` — Phase 2/3 owner rules remain the data boundary; this phase did not edit them
- `src/lib/userAuth.js`, `src/context/AuthContext.jsx`, `src/lib/firebase.js`, `src/lib/adminAuth.js`
- Admin pages and admin permissions
- `src/data/resources.json` and Drive URLs
- `package.json`
- Authentication providers and Firebase project configuration
- Phase 1, Phase 2, and Phase 3 reports

Nothing was committed, pushed, or deployed. Firestore rules were not deployed.

---

## 4. Data structures

Services resolve the Firebase Auth `currentUser.uid` themselves. Callers never pass a student id. Drive URLs and PDF bytes are not stored.

### Bookmarks — `users/{uid}/bookmarks/{fileId}`

| Field | Type | Notes |
| --- | --- | --- |
| `fileId` | resource id | Same as the document id |
| `title` | string, 1–300 | Snapshot title |
| `ext` | string, ≤20 | Optional |
| `path` | string, ≤500 | Catalog path snapshot, not a Drive URL |
| `groupId` | string, ≤40 | Subject route group |
| `folderId` | resource id or empty | Subject route folder |
| `yearId` | `1–4` or `null` | Optional |
| `subject` | string, ≤80 | Optional |
| `createdAt`, `updatedAt` | timestamp | Server time |

### Notes — `users/{uid}/notes/{noteId}`

| Field | Type | Notes |
| --- | --- | --- |
| `kind` | `note` or `page-ref` | `page-ref` when a page number is present |
| `fileId` | resource id or empty | Optional catalog link |
| `pageNumber` | integer `1–5000` or `null` | Manual entry only |
| `title` | string, 1–200 | Required |
| `body` | string, ≤4000 | Optional |
| `yearId` | `1–4` or `null` | Copied from the catalog snapshot when linked |
| `subject` | string, ≤80 | Catalog subject snapshot |
| `createdAt`, `updatedAt` | timestamp | Server time |

Display titles, subjects, years, and reopen routes are resolved from the local catalog by `fileId`. If the catalog entry is gone, the saved snapshot title is used when present.

Semester is not stored on catalog files, so Saved PDFs shows year when available and does not invent a semester.

---

## 5. Security checks

- Bookmark and notes services call `getStudentContext()`, which fails when no Firebase user is signed in.
- UI screens import `studentData.js`. They do not import Firestore.
- Bookmark uniqueness is the `fileId` document id. Rules also require `bookmarkId == fileId`.
- Rules reject extra bookmark fields, including Drive download URLs.
- Note writes require a safe note id, title/body length limits, and page numbers in range when present.
- `/notes` and `/dashboard` are UX gates. Firestore owner rules remain the data boundary.
- Guest Save PDF and Download both route to sign-in and do not write student documents.
- Admin custom claims still cannot read another student's bookmarks or notes.
- Parent `users/{uid}` writes remain admin-only.
- Rules in this repository are local only. They were not deployed or weakened.

Emulator isolation, including the Phase 4 list checks:

- Student A can create, read, list, update, and delete own bookmarks and notes.
- Student B cannot read, list, write, update, or delete Student A's bookmarks or notes.
- An unauthenticated client cannot read, list, or write those documents.
- An admin token cannot read Student A's bookmarks or notes.
- Page number `0`, a body over 4000 characters, and a bookmark with an extra URL field are rejected.

---

## 6. Tests

`package.json` has no unit-test script. The relevant automated suite is the Firestore emulator rules test.

| Check | Result |
| --- | --- |
| `firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"` | **PASS** — **79/79** |
| Student A cannot read or modify is covered by the emulator suite as Student B denial | **PASS** in emulator |
| Guest cannot write bookmarks or notes | **PASS** in emulator |
| Duplicate bookmark prevention | Implemented in `saveBookmark` via `fileId` document id; **not** exercised in a live signed-in browser session |
| Notes create, edit, delete | UI and services implemented; **not** exercised in a live signed-in browser session |
| Page-number validation | Service rejects non-integers and values outside `1–5000`; emulator rejects `0`; signed-in form was **not** opened |

Permission-denied log lines during the emulator run are expected for the negative cases. The suite still reported `79/79 passed`.

---

## 7. Build and diff-check results

| Check | Result |
| --- | --- |
| `npm run build` | **PASS** — Vite build + `gen-seo` (79 route documents, sitemap 66 URLs) |
| `git diff --check` | **PASS** — exit 0; Git printed LF/CRLF warnings only |
| Lints on notes, dashboard, bookmark button, bookmarks context, `App.jsx`, notes and bookmark services | **PASS** |
| `dist/notes/index.html` | `noindex, follow` |
| `/notes` and `/dashboard` in `dist/sitemap.xml` | Absent |
| `dist/robots.txt` | `Disallow: /notes` |

---

## 8. Regression results

Local Vite: `http://127.0.0.1:5173/`

| Check | Result |
| --- | --- |
| Home public browsing | **PASS** |
| PPS subject page lists files and shows guest **Save PDF** | **PASS** — href `/signin?next=/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` |
| Search `?q=UNIT-1` returns 210 results with guest **Save PDF** | **PASS** |
| `/questions/guaranteed` shows guest **Save PDF** | **PASS** |
| PDF preview opens the existing Drive iframe | **PASS** — questions preview used `https://drive.google.com/file/d/1hIOKmgVnwEBiiTaZXYXvf_QT6q7xiGPe/preview` |
| Preview toolbar includes **Save PDF** | **PASS** |
| Guest Download href remains `/signin?next=…` | **PASS** on subject, search, questions, and preview |
| Guest `/notes` redirects to `/signin?next=%2Fnotes` | **PASS** |
| Guest `/dashboard` redirects to `/signin?next=%2Fdashboard` | **PASS** |
| Guest sidebar does not show Personal notes | **PASS** |
| `/admin/login` shows Administrator sign in | **PASS** |
| Light theme | **PASS** |
| Dark theme on questions page | **PASS** — `data-theme="dark"`, no horizontal overflow at 390 |
| Desktop 1280 search | **PASS** — no horizontal overflow; Save PDF present |
| Tablet 768 search | **PASS** — no horizontal overflow |
| Mobile 390 subject, search, and questions | **PASS** after wrapping search/question rows |
| Auth, Firebase config, admin, catalog, and `package.json` | **PASS** — those files were not modified |
| Live student sign-in | **BLOCKED** — no student credentials in this session |
| Signed-in bookmark / unbookmark | **BLOCKED** — no student session |
| Signed-in notes create, edit, delete | **BLOCKED** — no student session |
| Dashboard Saved PDFs reflecting live bookmarks | **BLOCKED** — no student session; rules also undeployed |
| Student A vs Student B in the live UI | **BLOCKED** — no two student sessions; emulator rules did prove owner isolation |

Search and questions rows were wrapping incorrectly at 390 after **Save PDF** was added. `student.css` now lets those rows shrink and wrap, and long titles break instead of widening the page.

---

## 9. Limitations

1. **Rules are not deployed.** Live signed-in bookmark and notes loads against production Firebase are expected to fail with permission errors until the local `firestore.rules` file is published in a later, explicitly requested deploy.
2. **Signed-in bookmark and notes UI was not opened in the browser.** Saved state, duplicate prevention in the live UI, dashboard Saved PDFs with real rows, and notes CRUD still need a credentialed pass after rules deploy.
3. Page numbers are typed by the student. The Google Drive preview iframe cannot report the current page.
4. Semester is not present on catalog file records, so Saved PDFs shows year when available.
5. Dashboard Saved PDFs uses the page-level dashboard error if bookmark loading fails, rather than a separate section error.
6. Note body is optional. Title is required.
7. Privacy policy copy was not updated in this phase.
8. Public sidebar **NOTES** remains the existing study-notes link. Personal notes appear only in signed-in navigation.

---

## 10. Manual testing instructions

1. Start the app with `npm run dev` and open `http://127.0.0.1:5173/`.
2. Confirm Home still loads while signed out.
3. Open `/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY`. Confirm **Preview**, **Open**, guest **Download**, and guest **Save PDF**.
4. Click **Preview** and confirm the Drive preview opens, with **Save PDF** in the toolbar, then close it.
5. Click **Download** or **Save PDF** while signed out and confirm the browser goes to `/signin?next=…`.
6. Open `/search?q=UNIT-1` and `/questions/guaranteed` and confirm the same guest actions.
7. Open `/notes` and `/dashboard` while signed out and confirm redirect to sign-in.
8. Open `/admin/login` and confirm the administrator form still renders.
9. Toggle dark mode and light mode. Resize to desktop, tablet, and mobile widths.
10. After rules are deployed, sign in as Student A.
11. Save a PDF from a subject page, search, questions, and preview. Confirm the control changes to **Saved** and a second save does not create another row.
12. Open `/dashboard` and confirm Saved PDFs shows title, subject, year when available, and saved date. Preview and open the subject, then remove the bookmark.
13. Open `/notes`. Create a note, edit it, link a PDF, enter page `1`, search the list, then delete it after confirmation.
14. Try page `0` and page `5001` and confirm the form rejects them.
15. Sign in as Student B and confirm Student A's bookmarks and notes are not visible.
16. Confirm a guest still cannot write bookmarks or notes.
17. Open `/dashboard` and `/notes` in dark and light themes on desktop and mobile.

---

IMPLEMENTATION COMPLETE WITH ISSUES
