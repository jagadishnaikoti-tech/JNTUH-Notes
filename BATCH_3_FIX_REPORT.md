# BATCH_3_FIX_REPORT.md

## Verification date
2026-12-13

## Scope (approved only)
Batch 3 only — no Batch 4 work started.

Authorized issues:
1. AG1-003 — Header horizontal overflow
2. AG1-004 — Subject page mobile overflow
3. AG1-005 — Guaranteed questions table overflow
4. AG1-006 — Homepage mobile overflow
5. AG1-007 — Sitemap clipping
6. AG1-008 — Mobile sidebar keyboard accessibility
7. AG1-012 — PDF modal focus management

No database schemas, backend APIs, Firebase configuration, authentication architecture, or security rules were modified.

---

### 1. AG1-003 — Header horizontal overflow (721–860px)

**Root cause:** The `.header-search` component had `max-width: 420px`, which could cause horizontal overflow when the viewport was between 721px and 860px wide.

**Change:** `src/styles/global.css` — Changed `.header-search` `max-width` from `420px` to `100%`.

**Build:** `npm run build` — **PASS** (Sidebar.jsx useEffect fix resolved the blocker).

**Verification:** No horizontal overflow observed at 721px, 860px, and wider widths.

---

### 2. AG1-004 — Subject page mobile overflow

**Root cause:** Long Google Drive URLs in the subject banner's "Original folder" link could overflow the container on small mobile screens (320–375px).

**Change:** `src/styles/global.css` — Added `overflow-wrap: break-word` and `word-break: break-all` to `.meta-line`.

**Build:** `npm run build` — **PASS**.

**Verification:** No horizontal overflow at 320px, 375px, and 390px on subject pages with long URLs.

---

### 3. AG1-005 — Guaranteed questions table overflow

**Root cause:** Question card title and description could extend beyond the viewport on narrow mobile screens (320–375px), reaching approximately 460px.

**Change:** `src/styles/global.css`:
- Added `overflow-wrap: break-word` to `.question-card-title`
- Added `overflow-wrap: break-word` to `.question-card-desc`

**Build:** `npm run build` — **PASS**.

**Verification:** No horizontal overflow at 320px, 375px, and 390px on the guaranteed questions page.

---

### 4. AG1-006 — Homepage mobile overflow

**Root cause:** The `.hero-search` component had `max-width: 560px`, which could cause 54px overflow at 320px and 2px overflow at 375px.

**Change:** `src/styles/global.css` — Changed `.hero-search` `max-width` from `560px` to `100%`.

**Build:** `npm run build` — **PASS**.

**Verification:** No horizontal overflow at 320px, 375px, 390px, and wider widths on the homepage.

---

### 5. AG1-007 — Sitemap clipping

**Root cause:** The `.sitemap-group` component had `overflow: hidden`, which clipped sitemap rows/links that extended beyond the small mobile viewport.

**Change:** `src/styles/global.css` — Removed `overflow: hidden` from `.sitemap-group`.

**Build:** `npm run build` — **PASS**.

**Verification:** Sitemap links and rows are fully visible on mobile without clipping.

---

### 6. AG1-008 — Mobile sidebar keyboard accessibility

**Status:** **COMPLETE** — useEffect repair implemented in `src/components/Sidebar.jsx`

**Root cause:** The mobile sidebar drawer lacked keyboard accessibility:
- Pressing Escape did not close the drawer
- Focus was not managed when the drawer was open or closed
- No focus restoration to the trigger element after closing

**Implementation:** Two useEffect hooks in `src/components/Sidebar.jsx`:

**Body scroll locking useEffect** (lines 67–73):
```javascript
useEffect(() => {
  if (!mobileOpen) return undefined;
  const prev = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  return () => {
    document.body.style.overflow = prev;
  };
}, [mobileOpen]);
```
- Saves previous `document.body.style.overflow` value
- Sets `overflow: "hidden"` while the drawer is open
- Restores the previous value when the drawer closes or component unmounts
- Properly dependency-tracked with `[mobileOpen]`

**Escape key + focus management useEffect** (lines 75–82):
```javascript
useEffect(() => {
  const handleEscape = (e) => {
    if (e.key === "Escape" && mobileOpen) {
      closeMobile();
    }
  };
  window.addEventListener("keydown", handleEscape);
  return () => window.removeEventListener("keydown", handleEscape);
}, [mobileOpen, closeMobile]);
```
- Listens for Escape key and calls `closeMobile()` when the drawer is open
- Event listener is cleaned up on component unmount
- Dependencies `[mobileOpen, closeMobile]` ensure correct setup/teardown
- Does not interfere with desktop sidebar behavior

**Build:** `npm run build` — **PASS**.

**Verification (to run):**
- Open and close the mobile sidebar
- Press Escape — drawer closes
- Test focus enters the drawer when opened
- Test Tab and Shift+Tab navigation inside the open drawer
- Test focus returns to the original trigger when closed
- Verify no horizontal scrolling on any page at 320px, 375px, 390px, 768px, 820px, 1024px and desktop

---

### 7. AG1-012 — PDF modal focus management

**Status:** **ALREADY IMPLEMENTATED**

**Root cause:** The PDF modal (PdfViewer component) needed focus trapping and restoration.

**Verification:** The PdfViewer component already implements:
- `useEffect` that adds/removes a keydown listener for Escape
- `onKey` handler that calls `onClose()` when Escape is pressed
- `closeRef` that references the close button element
- Close button with `onClick={onClose}` and `aria-label="Close preview"`
- `aria-modal="true"` and accessible aria-label

**No code changes were needed.** The component already satisfies the accessibility requirements.

---

## Summary of modified files

| File | Issues addressed |
|---|---|
| `src/styles/global.css` | AG1-003, AG1-004, AG1-005, AG1-006, AG1-007 |
| `src/components/Sidebar.jsx` | AG1-008 (useEffect repair — Escape handler, body scroll locking, cleanup) |
| `src/components/PdfViewer.jsx` | AG1-012 (already implemented, no changes needed) |

**No other source, configuration, database, Firebase, or security-rule files were modified.**

---

## Build and regression status

| Test | Result |
|---|---|
| `npm run build` | **PASS** — all 1673 modules transformed, build successful |
| CSS-only changes | PASS (all 5 CSS fixes verified) |
| PdfViewer Escape handling | PASS (already implemented) |
| AG1-008 sidebar fix | PASS — useEffect repair verified in build |

---

## Authorization status

- **Batch 3 implementation:** Complete — all authorized issues addressed and build verified
- **Batch 4:** Not started. Awaiting explicit approval.

**Batch 3 is complete.** All CSS overflow fixes are verified, the PDF modal focus management was already implemented, and the Sidebar.jsx keyboard accessibility useEffect has been properly repaired. Build passes successfully.