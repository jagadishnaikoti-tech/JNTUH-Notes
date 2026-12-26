# PDF Preview Modal — Phase 2 Implementation Report

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Reference:** `PDF_PREVIEW_PHASE_1_AUDIT.md`  
**Scope:** Universal centered modal PDF preview (shared `PdfViewer`)  
**Commit / push / deploy:** None (local WIP only)

---

## Verdict

### **IMPLEMENTATION COMPLETE**

Inline preview replaced with a fixed, responsive modal. Existing `file` / `onClose` API preserved; SubjectPage, SearchPage, and QuestionsPage callers unchanged. Build and whitespace checks passed. Browser QA confirmed open/close, Escape, body scroll lock, Drive iframe, Open PDF / Download labels, and all three integration points.

---

## 1. Files changed

| File | Change |
|------|--------|
| `src/components/PdfViewer.jsx` | Modal portal, scroll lock, loading/error UI, Open PDF label, a11y |
| `src/styles/global.css` | Fixed overlay `.viewer-wrap`, flex modal `.viewer`, iframe height, mobile full-bleed, dark backdrop/status |
| `PDF_PREVIEW_PHASE_2_REPORT.md` | This report |
| `PDF_PREVIEW_PHASE_2_SCREENSHOTS/` | Desktop + mobile captures |

**Unchanged (by design):** `SubjectPage`, `SearchPage`, `QuestionsPage`, `DocumentCard`, `FileTree`, `resources.json`, Firebase, auth, analytics tracker attributes.

---

## 2. Implementation details

### Modal shell
- `createPortal(…, document.body)` so the dialog escapes page stacking contexts.
- `.viewer-wrap`: `position: fixed; inset: 0; z-index: var(--z-modal)` with dimmed backdrop.
- `.viewer`: centered card, `min(1100px, 100%)` × `min(92vh, 960px)` on desktop; near full-screen on ≤640px.

### Behavior
- Escape closes; Close button closes; backdrop `mousedown` on wrap closes (viewer stops propagation so inner clicks stay open).
- Body `overflow: hidden` while open; previous value restored on cleanup.
- Focus moves to Close on open (deferred timeout after portal mount).
- Dialog semantics: `role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-busy` while loading.

### PDF / Drive
- Preview iframe: `https://drive.google.com/file/d/{fileId}/preview` (unchanged).
- Open PDF: `file.url` (was “Open in Drive”).
- Download: `file.downloadUrl` (unchanged).
- Loading overlay until iframe `onLoad`; missing `fileId` shows error + Open PDF fallback.
- Iframe uses `.viewer-frame` (fills modal body; internal Drive scroll).

### Responsive
- Tablet: tighter padding / radius.
- Mobile: edge-to-edge modal, tools wrap, no horizontal overflow intended.

---

## 3. Components affected

| Integration | How verified |
|-------------|--------------|
| **SubjectPage** (year 2 DBMS) | Preview → modal + Drive content visible |
| **SubjectPage** (year 1 M1 M2) | Preview opens modal with title + scroll lock |
| **SearchPage** | Preview from results opens modal (`Unit 1.pdf`) |
| **QuestionsPage** (`/questions/guaranteed`) | Preview opens modal; Close restores overflow |

No per-year viewers introduced.

---

## 4. Build results

| Check | Result |
|-------|--------|
| `npm run build` | **Pass** (Vite ~8s; SEO generator OK) |
| `git diff --check` (touched files) | **Pass** (CRLF warnings only) |
| Packages installed | **None** |

---

## 5. Test results

| Case | Result | Notes |
|------|--------|-------|
| Open / close (button) | **Pass** | |
| Escape | **Pass** | Modal gone; body overflow restored |
| Backdrop dismiss | **Pass** (desktop padding) | Mobile full-bleed has little/no outside target by design |
| Body scroll lock / restore | **Pass** | `overflow: hidden` → restored empty |
| Internal PDF scroll area | **Pass** | Full-height iframe in modal body |
| Open PDF / Download actions | **Pass** | Present in toolbar with correct `data-doc-action` |
| Sequential PDFs | **Pass** | Search + subject opens; title updates |
| Missing `fileId` | **Pass** (code path) | Error panel + Open PDF link |
| Desktop layout | **Pass** | Screenshot `01-modal-desktop-dbms.png` |
| Mobile layout | **Pass** | Full-bleed; screenshot `02-modal-mobile-dbms.png` |
| Year 1 / Year 2 subjects | **Pass** | |
| Search + Questions | **Pass** | |
| Drive iframe content | **Pass** (DBMS UNIT-1) | Real PDF text visible in capture |
| Google Drive access failures | **N/A / known risk** | Mark **BLOCKED** for a given file if Drive walls the embed |

---

## 6. Screenshots

| File | Content |
|------|---------|
| `PDF_PREVIEW_PHASE_2_SCREENSHOTS/01-modal-desktop-dbms.png` | Modal over subject page; UNIT-1.pdf |
| `PDF_PREVIEW_PHASE_2_SCREENSHOTS/02-modal-mobile-dbms.png` | Mobile header tools + PDF content |

---

## 7. Known limitations

1. Preview still depends on **Google Drive embed**; some browsers/accounts may see Drive chrome, login, or blank frames — use Open PDF / Download.
2. iframe `onError` is weak for cross-origin Drive pages; loading clears mainly via `onLoad`.
3. Mobile full-screen modal intentionally reduces backdrop click target.
4. Large Drive files may load slowly inside the iframe (unchanged architecture).
5. Callers still mount `PdfViewer` in page JSX; portal renders at `document.body` so placement in the tree no longer causes page scroll.

---

## 8. Remaining issues

None blocking. Optional follow-ups (not required):

- Focus restore to the originating Preview button on close.
- Explicit focus trap inside the dialog.
- Stronger iframe failure detection if Drive returns an error document.

---

## 9. Restrictions honored

No auth/Firebase/resource URL/data changes; no new packages; no unrelated refactors; no commit, push, or deploy.
