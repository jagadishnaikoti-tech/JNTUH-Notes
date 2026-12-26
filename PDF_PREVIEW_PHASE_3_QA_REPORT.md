# PDF Preview Modal — Phase 3 Visual QA Report

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Reference:** `PDF_PREVIEW_PHASE_2_REPORT.md`  
**Environment:** Local Vite preview `http://127.0.0.1:4175/`  
**Mode:** Read-only (no source changes, no packages, no commit/push/deploy)

---

## Verdict

### **PASS WITH ISSUES**

The universal modal works across Subject (years 1–4), Search, and Questions. Close / Escape / backdrop / inside-click / body scroll lock & restore behave correctly. Responsive DOM metrics pass at 1920 / 1366 / 768 / 390 / 360. Real Drive PDF content was visibly confirmed on Search (DBMS UNIT-1), Questions (JAVA IMP), and Year 4 CC. Remaining issues are non-blocking: invalid Drive IDs do not trigger the app error UI (Google’s iframe still `onLoad`s), and mobile full-bleed leaves little backdrop click target by design.

---

## Screenshots

Folder: `PDF_PREVIEW_PHASE_3_SCREENSHOTS/`

| File | What it shows |
|------|----------------|
| `01-y1-m1-math-unit1-1920.png` | Year 1 M1 modal open (panel capture) |
| `01b-y1-m1-cdp-1920.png` | Year 1 CDP capture under emulation |
| `01-modal-desktop-dbms.png` | Phase 2 desktop DBMS modal (retained) |
| `02-modal-mobile-dbms.png` | Phase 2 mobile DBMS modal (retained) |
| `02-y2-dbms-unit1-1366.png` / `*-cdp.png` | Year 2 DBMS modal |
| `03-y4-cc-mobile-390-cdp.png` | Year 4 CC mobile; Cloud Computing content in Drive frame |
| `04-search-dbms-unit1.png` | Search → UNIT-1.pdf; DBMS text + page controls visible |
| `05-questions-java-imp.png` | Questions → JAVA IMP-QN's R22.pdf; UNIT 1 questions visible |

---

## Test 1 — Subject pages

| Case | Status | Evidence |
|------|--------|----------|
| 1st Year M1 — `MATH UNIT-1.pdf` | **PASS** | Modal centered (`wrapTop: 0`), title correct, Drive preview URL, Open PDF / Download / Close present; body `overflow: hidden` |
| 1st Year M2 — `Unit 1.pdf` (ODE & VC) | **PASS** | Sequential open after M1; title `Unit 1.pdf`; distinct Drive `fileId` |
| 2nd Year DBMS — `UNIT-1.pdf` | **PASS** | Modal + cross-origin Drive iframe; Open PDF / Download / Close |
| 3rd Year DAA — `IMP QN's.pdf` | **PASS** | Modal + cross-origin iframe; close restores overflow |
| 4th Year CC — `CC_UNIT-1_Material.pdf` | **PASS** | Modal + Drive content (Cloud Computing notes) visible in mobile capture |
| Page does not scroll to bottom on open | **PASS** | Fixed overlay at `top: 0`; no jump-to-bottom after open |
| Open PDF / Download | **PASS** | `target=_blank` + correct Drive `view` / `uc?export=download` hrefs (navigation left to browser; links verified) |
| Close | **PASS** | Close button and Escape |

---

## Test 2 — Other integrations

| Case | Status | Evidence |
|------|--------|----------|
| SearchPage — `UNIT-1.pdf` (DBMS) | **PASS** | Title `UNIT-1.pdf`; iframe id `17ISlIsQPYt7ZqdxeHeLhCGz_31IjIYP2`; screenshot shows “DATABASE MANAGEMENT SYSTEM” content |
| QuestionsPage — `JAVA IMP-QN's R22.pdf` | **PASS** | Correct title; screenshot shows “OBJECT ORIENTED PROGRAMMING THROUGH JAVA IMPORTANT QUESTIONS - R22” |

---

## Test 3 — Modal interactions

| Case | Status | Notes |
|------|--------|-------|
| Close button | **PASS** | Closes; overflow restored |
| Escape | **PASS** | Year 1 + Questions |
| Backdrop click | **PASS** | `mousedown` on `.viewer-wrap` closes |
| Click inside modal | **PASS** | `mousedown` on `.viewer` keeps open |
| Background scroll lock | **PASS** | `document.body.style.overflow === 'hidden'` while open |
| Scroll restoration | **PASS** | Overflow restored to `''` on close |
| Sequential PDFs | **PASS** | M1 → M2; Search then other pages |
| Reopen previously viewed PDF | **PASS** | MATH UNIT-1 reopened with same title/`fileId` |

---

## Test 4 — Responsive

Measured with `Emulation.setDeviceMetricsOverride` while Year 4 CC modal was open:

| Viewport | Centered | Fits | Tools in view | h-overflow | Status |
|----------|----------|------|---------------|------------|--------|
| 1920×1080 | yes | yes (1100×960) | yes | no | **PASS** |
| 1366×768 | yes | yes (1100×707) | yes | no | **PASS** |
| 768×1024 | yes | yes (744×963) | yes | no | **PASS** |
| 390×844 | yes | yes (390×844 full-bleed) | yes | no | **PASS** |
| 360×800 | yes | yes (360×800 full-bleed) | yes | no | **PASS** |

Note: IDE `browser_take_screenshot` often shows the narrow panel, not the emulated CSS viewport. Fit/overflow judgments use DOM metrics + CDP captures. Some CDP PNGs under emulation appear tiled (tooling artifact); layout metrics still pass.

---

## Test 5 — Error handling

| Case | Status | Notes |
|------|--------|-------|
| Missing `fileId` | **PASS** | Forced via React state (read-only probe). Error: “Preview is unavailable for this document. Open PDF instead.” |
| Invalid Drive `fileId` | **PASS WITH ISSUES** | Modal stays open with iframe `…/NOT_A_REAL_…/preview`. Google page still fires `onLoad`, so app `frameState` becomes `ready` and **app error UI does not show**. Open PDF / Download still point at the bad id. |
| Google Drive loading failure | **Not reproduced as hard fail** | Representative files loaded (cross-origin iframe + visible content on Search / Questions / CC). Mark individual embeds **BLOCKED** only if a given file shows Drive login/deny — none of the primary samples did in this run. |
| Loading state | **PASS** | “Loading preview…” observed before iframe ready |

---

## Test 6 — Regression

| Case | Status | Notes |
|------|--------|-------|
| Preview buttons on cards | **PASS** | Present on Subject / Search / Questions |
| Open / Download on cards | **PASS** | Still present beside Preview (Questions: 23 Preview / 26 Download counted) |
| Console errors from modal | **PASS** | No app-level modal failures observed during QA; Drive iframe is cross-origin (expected) |

---

## Defects

| ID | Severity | Description |
|----|----------|-------------|
| P3-1 | Low | Invalid / inaccessible Drive IDs do not trigger the in-app error panel because iframe `onLoad` still fires. Users may see a blank/Drive error inside the frame instead of “Preview is unavailable…”. |
| P3-2 | Info | Mobile full-bleed modal intentionally removes most backdrop click area; Escape + Close remain. |

No blocker defects found for the Phase 2 modal shell.

---

## Restrictions honored

- Read-only testing only  
- No source edits, package installs, commits, pushes, or deploys  

---

## Final verdict

**PASS WITH ISSUES**
