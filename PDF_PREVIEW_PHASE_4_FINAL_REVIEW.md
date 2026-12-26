# PDF Preview Modal — Phase 4 Final Review

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**References:** `PDF_PREVIEW_PHASE_1_AUDIT.md`, `PDF_PREVIEW_PHASE_2_REPORT.md`, `PDF_PREVIEW_PHASE_3_QA_REPORT.md`  
**Mode:** Read-only review — no source edits, no commit, no push, no deploy

---

## Verdict

### **READY TO COMMIT**

Shared modal architecture is sound, Drive URL contracts are preserved, build and whitespace checks pass, and Phase 3 QA found no blockers. The invalid Drive-ID “false ready” case is a known cross-origin limitation; no safe, reliable detection improvement is available without PDF.js, timeouts, or weakening security. Leave it documented.

---

## 1. Final architecture review

### Shared viewer (requirement 1)

| Integration | Uses shared `PdfViewer` | Per-year fork |
|-------------|-------------------------|---------------|
| `SubjectPage.jsx` | Yes — `<PdfViewer file={preview} onClose={…} />` | None |
| `SearchPage.jsx` | Yes — same API | None |
| `QuestionsPage.jsx` | Yes — same API | None |

Callers unchanged in this campaign. One component covers all years/subjects.

### Drive URL contract (requirement 2)

| Action | Pattern | Status vs pre-modal |
|--------|---------|---------------------|
| Preview iframe | `https://drive.google.com/file/d/{fileId}/preview` | **Unchanged** |
| Open PDF | `file.url` (fallback: embed → download → `#`) | **Primary path unchanged**; fallbacks are additive safety |
| Download | `file.downloadUrl` (fallback: `file.url` → `#`) | **Primary path unchanged** |

Label text changed from “Open in Drive” → “Open PDF”; `data-doc-action` values (`open` / `download`) preserved for `PdfClickTracker`. No `resources.json` / Firebase / auth changes.

### Portal + cleanup (requirement 3)

- Modal rendered with `createPortal(…, document.body)` — escapes page stacking / inline bottom-mount scroll bug from Phase 1.
- Effect cleanup clears focus timer, removes `keydown` listener, restores `document.body.style.overflow`.
- Unmount when `file` is null returns `null` (portal gone).

### Body scroll lock (requirement 4)

- Same pattern as `Sidebar.jsx`: save previous `overflow`, set `hidden`, restore on cleanup.
- Phase 3 confirmed lock while open and restore on Close / Escape / backdrop.

### Escape + backdrop (requirement 5)

- Escape: `preventDefault` + `onClose`.
- Backdrop: `onMouseDown` on `.viewer-wrap` when `target === currentTarget` (mousedown preferred so iframe does not steal the gesture).
- Panel: `stopPropagation` on `.viewer` so inner clicks do not dismiss.

### Accessibility / keyboard (requirement 6)

| Item | Status |
|------|--------|
| `role="dialog"` + `aria-modal="true"` | Present |
| `aria-labelledby` → title | Present |
| `aria-busy` while loading | Present |
| Close `aria-label` + initial focus | Present (deferred after portal attach) |
| Escape closes | Present |
| Loading `role="status"` / error `role="alert"` | Present |
| Full focus trap / restore focus to Preview trigger | **Not implemented** (optional follow-up; not a commit blocker) |

### Responsive CSS / overflow (requirement 7)

- Desktop: fixed overlay, centered `min(1100px, 100%)` × `min(92vh, 960px)`.
- ≤900px / ≤640px: tighter padding; mobile near full-bleed.
- Flex column + `min-height: 0` on body/frame avoids typical overflow traps.
- Phase 3 DOM metrics: no horizontal overflow at 1920 / 1366 / 768 / 390 / 360; tools remain in view.

### Analytics compatibility

`PdfClickTracker` still scopes via `.viewer` / `.viewer-title` and `data-doc-action` — compatible with portal (events bubble from portaled nodes under `document`).

---

## 2. Security review (requirement 8)

| Control | Assessment |
|---------|------------|
| External links `rel="noopener noreferrer"` | Preserved on Open / Download / error fallback |
| `target="_blank"` | Preserved |
| iframe `src` host | Constrained to Google Drive preview URL built from `fileId` |
| iframe `allow` | `autoplay` only — **same as HEAD** |
| iframe `sandbox` | **Absent before and after** — intentional |

**Sandbox recommendation:** Do **not** add a restrictive `sandbox` for this commit. Drive’s preview player needs scripts/same-origin features inside Google’s frame; a tight sandbox commonly blanks or breaks the embed. Adding a loose sandbox that still allows scripts provides little benefit and risks regressions. Do not broaden `allow` either.

Cross-origin isolation of Drive content is the main hard boundary: the parent page cannot read iframe DOM (correct). No new package or PDF.js surface was introduced.

---

## 3. Invalid PDF limitation assessment (requirement 9)

### What works today

- Missing / empty `fileId` → app error panel: “Preview is unavailable…” + Open PDF link.
- Network-level iframe `onError` → error state (rarely fires for cross-origin Drive).

### What does not work reliably

- **Bogus or access-denied Drive IDs:** Google still serves an HTML error/login page. The iframe fires **`onLoad`**, so the app sets `ready` and hides the loading overlay. Parent JS **cannot** inspect the iframe document (cross-origin).

### Safe improvement options considered

| Approach | Verdict |
|----------|---------|
| Treat `onLoad` as “valid PDF” | **Invalid** — loads Google chrome/error too |
| Timeout → assume failure | **Rejected** — flaky on slow networks; false positives |
| Read iframe content / title | **Impossible** cross-origin without cooperation |
| PDF.js / new deps | **Out of scope / forbidden** |
| Proxy / server-side HEAD of Drive | New backend surface; not in this campaign |

**Recommendation:** Leave as a **known limitation**. Users still have Open PDF and Download. Document in release notes if needed. No code change required before commit.

---

## 4. Regression assessment (requirement 10)

| Risk | Level | Notes |
|------|-------|-------|
| Callers break | Low | API still `file` + `onClose` |
| Wrong Drive URLs | Low | Primary paths identical to HEAD |
| Page scroll on preview | Fixed | Portal + fixed overlay |
| Double overflow with mobile sidebar | Low | Both save/restore `overflow`; rare race if both open |
| `onClose` inline identity re-runs effect | Low | Restarts lock/focus; functionally OK |
| Theme dark viewer styles | Low | Dark backdrop/status updated with modal; build OK |
| Unrelated WIP files | N/A | Many untracked reports remain; **do not** bundle into this commit |

Phase 3: **PASS WITH ISSUES** — only the known invalid-ID / mobile-backdrop notes above.

---

## 5. Build results

| Check | Result |
|-------|--------|
| `npm run build` | **Pass** (Vite ~8.8s; SEO generator OK) |
| `git diff --check` (`PdfViewer.jsx`, `global.css`) | **Pass** (CRLF warning only on `global.css`) |

---

## 6. Exact files intended for commit

**Required (implementation):**

1. `src/components/PdfViewer.jsx`
2. `src/styles/global.css`

**Optional (docs / evidence — include only if the commit message/docs policy wants them):**

- `PDF_PREVIEW_PHASE_1_AUDIT.md`
- `PDF_PREVIEW_PHASE_2_REPORT.md`
- `PDF_PREVIEW_PHASE_2_SCREENSHOTS/`
- `PDF_PREVIEW_PHASE_3_QA_REPORT.md`
- `PDF_PREVIEW_PHASE_3_SCREENSHOTS/`
- `PDF_PREVIEW_PHASE_4_FINAL_REVIEW.md`

**Do not commit with this change (unrelated untracked / other campaigns):**

- `DARK_LIGHT_MODE_*`, `GOOGLE_AUTH_*`, `MOBILE_*`, `RESPONSIVE_*`, `theme-test-screenshots/`, etc.

Git currently shows only these two paths **modified** for the PDF modal work: `PdfViewer.jsx`, `global.css`.

---

## 7. Remaining known issues

1. **Invalid / denied Drive embeds** do not show the in-app error panel (cross-origin `onLoad`). Open PDF / Download remain available.
2. **No focus trap / return-focus** to the Preview control (nice-to-have a11y).
3. **Mobile full-bleed** reduces backdrop click target; Escape + Close remain.
4. **Drive access / login walls** for some accounts or files — environmental, not a modal defect; mark those cases BLOCKED in future QA rather than PASS.

None block commit.

---

## Restrictions honored

Read-only review; no source edits; no commit; no push; no deploy.

---

## Final status

**READY TO COMMIT**
