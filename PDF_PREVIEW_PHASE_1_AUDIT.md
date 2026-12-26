# PDF Preview System — Phase 1 Audit (Read Only)

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Scope:** Replace inline PDF preview with a centered modal viewer (all years / all subjects)  
**Mode:** READ ONLY — no code, package, commit, push, or deploy changes in this phase

---

## 1. Executive summary

PDF preview is already **centralized** in a single component, `PdfViewer`, used by subject pages (all years), search, and question sets. Files live on **public Google Drive** (enumerated in `resources.json`), not Firebase Storage. Preview uses a **Google Drive iframe embed** (`/file/d/{fileId}/preview`).

The “scrolls down” behavior is architectural: `PdfViewer` is rendered **inline at the bottom of the page** and focuses its close button on mount, so the browser scrolls to it. There is **no separate PDF.js / year-specific viewer**.

**Recommendation: READY FOR IMPLEMENTATION** — convert the existing `PdfViewer` shell to a fixed modal (reuse existing modal/backdrop patterns + body scroll lock). One component change covers every year and subject.

---

## 2. Existing architecture

```
DocumentCard / Search ResultRow / QuestionSetRow
        │  onPreview(file)  [data-doc-action="view"]
        ▼
Page state: preview (SubjectPage | SearchPage | QuestionsPage)
        ▼
<PdfViewer file={preview} onClose={…} />
        │
        ├─ iframe → https://drive.google.com/file/d/{fileId}/preview
        ├─ Open   → file.url  (Drive /view)     [data-doc-action="open"]
        └─ Download → file.downloadUrl (uc?export=download) [data-doc-action="download"]
        
PdfClickTracker (capture-phase) → analytics pdf_click events
```

### 2.1 Relevant files

| Path | Role |
|------|------|
| `src/components/PdfViewer.jsx` | **Only** in-app PDF/document preview UI |
| `src/components/DocumentCard.jsx` | Subject file card: Preview / Open / Download |
| `src/components/FileTree.jsx` | Recursive folder tree → `DocumentCard` + `onPreview` |
| `src/pages/SubjectPage.jsx` | All subjects (any year/group): mounts `PdfViewer` |
| `src/pages/SearchPage.jsx` | Search results Preview → `PdfViewer` |
| `src/pages/QuestionsPage.jsx` | Guaranteed/short Q sets Preview → `PdfViewer` |
| `src/components/analytics/PdfClickTracker.jsx` | Site-wide open/view/download tracking |
| `src/data/resources.json` | Crawled Drive folders/files (`fileId`, `url`, `downloadUrl`, …) |
| `src/data/site.js` | `getResourceByFolderId`, years/groups accessors |
| `src/data/questions.js` | Question-set file metadata (same Drive URL shape) |
| `src/lib/search.js` | Search index includes `fileId` / `downloadUrl` |
| `src/styles/global.css` | `.viewer*`, `.viewer-frame`, `.modal-backdrop` / `.modal-card` |
| `src/components/CopyrightModal.jsx` | Existing **fixed** modal pattern (reuse for UX/CSS ideas) |
| `src/components/ModalContext.jsx` | Copyright-only modal provider (not PDF) |
| `src/styles/admin.css` | `.admin-modal-backdrop` (admin notices — unrelated to study PDFs) |

**Not used for study PDFs:** Firebase Storage, PDF.js, `react-pdf`, per-year viewer components.

### 2.2 Current Preview button flow

1. User opens a subject via `/subject/year{N}/{folderId}` (years 1–4 share `SubjectPage` + `FileTree`), or Search / Questions.
2. Clicks **Preview** on `DocumentCard` (or search/questions row) → `onPreview(file)`.
3. Parent sets `preview` state to the file object.
4. `PdfViewer` mounts **below** the document list inside `<main>` (inline, not `position: fixed`).
5. `useEffect` focuses the close button → browser scrolls the page to the viewer (“scrolls down”).
6. iframe loads Drive’s preview embed; toolbar offers **Open in Drive** and **Download**.
7. Escape / backdrop click / Close clears `preview`.

There is **no dedicated `scrollIntoView` call**; scroll is a side effect of focus + inline placement.

### 2.3 PDF URL and storage flow

| Field | Source | Example shape |
|-------|--------|----------------|
| `fileId` | `resources.json` (Drive file id) | `15FJrdFUYXpLr7XMtOwrAfzm56dxXP0LU` |
| `url` | Drive view link | `https://drive.google.com/file/d/{id}/view` |
| `downloadUrl` | Drive export | `https://drive.google.com/uc?export=download&id={id}` |
| Embed (computed) | `PdfViewer` | `https://drive.google.com/file/d/{id}/preview` |

- Inventory is a **static crawl** of public Google Drive folders (see comments in `site.js` / privacy policy).
- Firebase config exposes a storage bucket env var for the app project, but **study PDFs are not served from Firebase Storage**.
- All years/subjects use the same `resources.groups` → `FileTree` → `DocumentCard` → `PdfViewer` path. Learn Code / syllabus folders also use `SubjectPage` with different `groupId`.

### 2.4 Rendering method

| Question | Answer |
|----------|--------|
| iframe / embed / object / PDF.js? | **iframe** to Google Drive preview |
| Library in `package.json`? | **None** (no pdfjs / react-pdf) |
| Year-specific viewers? | **No** — one `PdfViewer` |
| Common component for all subjects? | **Yes** |

### 2.5 Open / Download today

| Action | Control | Target |
|--------|---------|--------|
| Open | `file.url` — label **“Open in Drive”** | New tab |
| Download | `file.downloadUrl` | New tab (`uc?export=download`) |
| Analytics | `data-doc-action` = `open` \| `view` \| `download` | `PdfClickTracker` |

Desired copy “Open PDF” is a label change only; URLs already exist.

---

## 3. Reusable pieces available

| Asset | Reuse for modal PDF? |
|-------|----------------------|
| `PdfViewer` + Drive iframe | **Yes — primary refactor target** |
| `.modal-backdrop` / `.modal-card` (`CopyrightModal`) | Pattern for fixed overlay, Escape, click-outside, focus |
| `Sidebar.jsx` body `overflow: hidden` while open | Pattern for **background scroll lock** |
| `.viewer-frame` CSS (`height: min(78vh, 900px)`) | Intended iframe height — **currently unused** by `PdfViewer` iframe (no `className`) |
| `.admin-modal-backdrop` | Admin-only; do not couple study PDFs to admin CSS |
| `ModalProvider` / `CopyrightModal` | Do **not** overload for PDFs; keep copyright separate |

---

## 4. Problems identified

| ID | Issue | Impact |
|----|-------|--------|
| P1 | Viewer is **inline** (`.viewer-wrap` not fixed) | Page grows; user must scroll / auto-scrolls on focus |
| P2 | Focus on Close scrolls page to bottom | Matches reported “Preview scrolls down” UX |
| P3 | **No body scroll lock** while preview open | Background still scrollable |
| P4 | iframe missing `.viewer-frame` class | Height styling may be inconsistent / underspecified (`.viewer-body` has no CSS rules) |
| P5 | Drive iframe dependency | Large files, “Sign in to Google”, X-Frame / cookie quirks, mobile Drive chrome |
| P6 | No in-app loading / error UI for iframe | Failures look like blank iframe |
| P7 | Download via Drive `uc?export=download` | Virus-scan interstitial on large files; not a direct blob download |
| P8 | QuestionsPage filters previewable exts | Non-previewable types correctly skip Preview; Drive may still fail for some Office types inside iframe |
| P9 | Admin notice “Preview” | Unrelated modal for ingest notices — out of scope |

---

## 5. Recommended implementation

### Preferred approach (cleanest, no duplication)

**Refactor `PdfViewer` into a centered fixed modal** while keeping the same props API (`file`, `onClose`) and Drive iframe.

1. **Shell:** Make `.viewer-wrap` (or wrap with `.modal-backdrop`) `position: fixed; inset: 0; z-index: var(--z-modal);` with centered panel; dimmed backdrop; click-outside closes.
2. **Body scroll lock:** On mount set `document.body.style.overflow = 'hidden'` (same pattern as `Sidebar`); restore on unmount.
3. **Inner scroll:** Constrain modal height (e.g. `min(90vh, …)`); iframe uses `.viewer-frame` so **PDF pages scroll inside the viewer**.
4. **Actions:** Keep Open (`file.url`) and Download (`file.downloadUrl`); optionally rename “Open in Drive” → “Open PDF”.
5. **A11y:** Keep `role="dialog"`, `aria-modal`, Escape, initial focus; optionally restore focus to the Preview button on close (nice-to-have).
6. **Pages:** Prefer **zero** page logic changes — `SubjectPage` / `SearchPage` / `QuestionsPage` already pass the same API → **all years/subjects update automatically**.
7. **Analytics:** Preserve `data-doc-id` / `data-doc-action` so `PdfClickTracker` keeps working.
8. **Do not** add PDF.js or per-year viewers unless Drive embed proves unacceptable in QA.

### Optional later enhancements (not required for MVP)

- Explicit loading spinner / “Open in Drive if preview fails” message.
- Portal (`createPortal`) to `document.body` to escape stacking contexts.
- Focus trap inside the modal.

---

## 6. Files expected to change (implementation phase)

| File | Likely change |
|------|----------------|
| `src/components/PdfViewer.jsx` | Modal shell, scroll lock, iframe class, optional label tweak |
| `src/styles/global.css` | Fixed overlay styles for `.viewer-wrap` / `.viewer-body` / iframe; dark-mode already partially covered |

**Usually unchanged:** `DocumentCard`, `FileTree`, `SubjectPage`, `SearchPage`, `QuestionsPage`, `resources.json`, Firebase, analytics tracker (attributes stay).

**Do not touch for this feature:** Admin ingest notice preview, Firebase auth/storage.

---

## 7. Risks and testing requirements

### Risks

- Google Drive embed blocked or login-walled for some accounts/browsers.
- iOS Safari iframe scrolling / height quirks.
- Stacking under sticky header/sidebar if z-index wrong.
- Breaking analytics if `data-doc-*` attributes move off the dialog root.
- Large PDFs slow to load inside iframe (inherent to Drive).

### Testing checklist (next phase)

- Preview from **1st / 2nd / 3rd / 4th year** subject pages (at least one subject each).
- Nested `FileTree` folder → Preview.
- Search result Preview + Download + Open.
- Questions page Preview (pdf + one Office type if available).
- Desktop + mobile + tablet: modal centered, iframe scrolls, background locked.
- Escape, Close, backdrop click.
- Theme light/dark on viewer chrome.
- Confirm `pdf_click` still fires for view/open/download.
- PDF that fails to embed still allows Open/Download.

---

## 8. Clarifications (non-blocking)

None required to start. Optional product choices:

1. Button label: keep “Open in Drive” vs “Open PDF”.
2. Whether Preview should stay limited to certain extensions (Questions already filters; DocumentCard currently offers Preview for all files passed `onPreview`).

---

## 9. Final recommendation

### **READY FOR IMPLEMENTATION**

Architecture is already unified around one `PdfViewer` and Google Drive URLs. The gap is presentation (inline + focus scroll) rather than data plumbing. Implementing a modal shell in `PdfViewer` (+ CSS) is the lowest-risk path to the requested UX across **all years and subjects** without duplicating viewers.
