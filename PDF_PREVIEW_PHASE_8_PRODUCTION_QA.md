# PDF Preview Modal — Phase 8 Production Visual QA

**Website:** https://jntuh-notes.vercel.app  
**Production commit:** `17450b16ab7bb728a43865ca0d9e4b40a79add40`  
**Commit message:** Add universal PDF preview modal  
**Date:** 2026-12-18  
**Mode:** Production READ-ONLY — no source/PDF/Firebase changes; no commit/push/deploy

---

## Verdict

### **PASS WITH ISSUES**

Production modal works across Subject years 1–4, Search, and Questions. Centered popup, no jump-to-bottom, scroll lock/restore, Escape/backdrop/Close, Open PDF / Download hrefs, and responsive metrics all pass. Real Drive content was visible for Search (DBMS), Questions (JAVA), and Year 4 CC. Remaining notes are the known cross-origin invalid-ID limitation and reduced mobile backdrop click target — not false failures.

---

## Screenshots

Folder: `PDF_PREVIEW_PHASE_8_SCREENSHOTS/`

| File | Content |
|------|---------|
| `01-prod-y1-m1-desktop.png` | Year 1 — MATH UNIT-1.pdf modal |
| `02-prod-y2-dbms-desktop.png` | Year 2 — DBMS UNIT-1.pdf modal |
| `03-prod-y4-cc-mobile-390.png` | Year 4 — CC_UNIT-1_Material.pdf; Cloud Computing notes visible |
| `04-prod-search-dbms.png` | Search — UNIT-1.pdf; DATABASE MANAGEMENT SYSTEM visible; page 1/24 |
| `05-prod-questions-java.png` | Questions — JAVA IMP-QN's R22.pdf; OOP questions visible |

---

## 1. Subject pages

| Case | Status | Notes |
|------|--------|-------|
| 1st Year M1 — `MATH UNIT-1.pdf` | **PASS** | Centered; `wrapTop: 0`; Drive preview cross-origin; Open PDF / Download `_blank` |
| 1st Year M2 — `Unit 1.pdf` | **PASS** | Distinct Drive id; sequential open after M1 |
| 2nd Year DBMS — `UNIT-1.pdf` | **PASS** | Modal + lock; correct title |
| 3rd Year DAA — `IMP QN's.pdf` | **PASS** | Modal open/close restores overflow |
| 4th Year CC — `CC_UNIT-1_Material.pdf` | **PASS** | Mobile shot shows Cloud Computing PDF content |

Page does **not** scroll to bottom on open (`wrapTop: 0`, fixed overlay).

---

## 2. Other integrations

| Case | Status | Notes |
|------|--------|-------|
| SearchPage — `UNIT-1.pdf` (DBMS) | **PASS** | Title + iframe id `17ISlIs…`; DBMS definitions visible; internal page controls |
| QuestionsPage — `JAVA IMP-QN's R22.pdf` | **PASS** | Correct title; JAVA important questions content visible |

---

## 3. Modal functionality

| Case | Status | Notes |
|------|--------|-------|
| Centered popup | **PASS** | Desktop 1100×707 @ 1366×768 |
| No scroll-to-bottom | **PASS** | |
| Correct PDF | **PASS** | Titles + visible content on Search / Questions / CC |
| Internal PDF scroll | **PASS** | Drive viewer scrollbar / page controls in screenshots |
| Close button | **PASS** | |
| Escape | **PASS** | Year 1 + Questions; overflow restored |
| Backdrop click | **PASS** | `mousedown` on wrap |
| Click inside keeps open | **PASS** | |
| Body scroll lock / restore | **PASS** | `hidden` → `''` |
| Open PDF | **PASS** | `target=_blank` + Drive `/view` href verified (tab open left to browser) |
| Download | **PASS** | `target=_blank` + `uc?export=download` href verified |

---

## 4. Responsive checks

Measured with device metrics while Year 4 CC modal open:

| Viewport | Centered | Fits | Tools in view | h-overflow | Status |
|----------|----------|------|---------------|------------|--------|
| Desktop 1366×768 | yes | yes | yes | no | **PASS** |
| Tablet 768×1024 | yes | yes (744×963) | yes | no | **PASS** |
| Mobile 390×844 | yes | full-bleed 390×844 | yes | no | **PASS** |
| Mobile 360×800 | yes | full-bleed 360×800 | yes | no | **PASS** |

---

## 5. Regression

| Case | Status | Notes |
|------|--------|-------|
| PDF cards render | **PASS** | Subject / Search / Questions lists intact |
| Card Open / Download | **PASS** | Present beside Preview (Questions: 23 Preview / 26 Download) |
| Search + Questions previews | **PASS** | |
| Console errors (app-level) | **PASS** | No modal failures observed; Drive iframe cross-origin expected |

---

## 6. Error handling

| Case | Status | Notes |
|------|--------|-------|
| Missing `fileId` | **PASS** | Forced state probe: “Preview is unavailable for this document. Open PDF instead.” |
| Invalid Drive ID / Drive wall via iframe | **Known limitation** | Cross-origin `onLoad` cannot distinguish Google error pages from PDFs. Not recorded as FAIL. Open PDF / Download remain available. |

---

## Defects

| ID | Severity | Description |
|----|----------|-------------|
| P8-1 | Info | Invalid/denied Drive embeds may show Drive chrome instead of in-app error (known). |
| P8-2 | Info | Mobile full-bleed reduces backdrop click area; Escape + Close remain. |

No production blockers.

---

## Restrictions honored

Production read-only; no source/PDF/Firebase edits; no commit, push, or deploy.

---

## Final verdict

**PASS WITH ISSUES**
