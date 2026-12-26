# PDF Download Authentication — Phase 2 Report

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Reference:** `PDF_DOWNLOAD_AUTH_PHASE_1_AUDIT.md`  
**Mode:** Implementation only — no commit, push, deploy, packages, Firebase, or Drive URL changes

---

## Verdict

### **IMPLEMENTATION COMPLETE**

All four labeled Download surfaces now use a shared `AuthDownloadLink` gated on existing `useAuth()`. Guests are sent to `/signin?next=…` (existing `safeNext` flow). Authenticated students keep the original Drive download anchors. Preview and Open remain ungated. No auto-download after login.

---

## 1. Files changed

| File | Change |
|------|--------|
| `src/components/AuthDownloadLink.jsx` | **New** — shared gated Download control + pending-intent helpers |
| `src/components/DocumentCard.jsx` | Download → `AuthDownloadLink` |
| `src/pages/SearchPage.jsx` | ResultRow Download → `AuthDownloadLink` |
| `src/pages/QuestionsPage.jsx` | QuestionSetRow Download → `AuthDownloadLink` |
| `src/components/PdfViewer.jsx` | Modal toolbar Download → `AuthDownloadLink` |
| `src/pages/SignUp.jsx` | Subtitle copy + preserve `?next=` on “Sign in” link |
| `src/pages/SignIn.jsx` | Preserve `?next=` on “Create an account” link |
| `src/pages/PrivacyPolicy.jsx` | Guest download wording aligned with policy |

**Not modified:** `AuthContext.jsx`, `userAuth.js`, Firebase config, Firestore rules, Google Sign-In internals, `resources.json` / Drive URLs.

---

## 2. Shared control implementation

`AuthDownloadLink` (`src/components/AuthDownloadLink.jsx`):

- Reads `useAuth()` → `isAuthenticated` / `status`.
- **`status === "loading"`:** disabled button (`Checking sign-in before download`) — no Drive href flash.
- **Authenticated:** `<a href={downloadUrl} data-doc-action="download" target="_blank" rel="noopener noreferrer">` (same URLs as before).
- **Guest:** same visual classes/children; `href="/signin?next={encodeURIComponent(path+search)}"`; `aria-label` / `title` = sign-in required; **no** `data-doc-action="download"` (analytics only on real Drive clicks).
- On guest click: stores optional intent in `sessionStorage` key `jntuh_pending_download` (`path`, `fileId`, `title`).
- After return while authenticated: first mounted control consumes intent and shows toast via existing `useToast`: *“You’re signed in. Tap Download again to save the file.”* — **never** auto-triggers Drive download.

---

## 3. Gated entry points

| # | Surface | Status |
|---|---------|--------|
| 1 | DocumentCard (Subject pages) | Gated |
| 2 | SearchPage `ResultRow` | Gated |
| 3 | QuestionsPage `QuestionSetRow` | Gated |
| 4 | PdfViewer modal toolbar | Gated |

Repo grep: no remaining `data-doc-action="download"` outside `AuthDownloadLink` (authenticated branch) and analytics helpers.

**Ungated by design:** Preview, Open / Open PDF, Search title open links, Site Map Drive links.

---

## 4. Authentication behavior

| Scenario | Behavior |
|----------|----------|
| Guest Download | Navigate to existing `/signin?next=<current path+search>` |
| Sign-in ↔ Sign-up switch | `?next=` preserved on both alt links |
| Email/password success | Existing SignIn/SignUp → `navigate(safeNext(next))` |
| Google popup / redirect | Unchanged; still honor `next` / sessionStorage redirect target |
| After login | Return to page; toast if intent present; user clicks Download again |
| Authenticated Download | Original `uc?export=download` (or provided href) in new tab |

---

## 5. Test results

### Automated / local build

| Check | Result |
|-------|--------|
| `npm run build` | **PASS** |
| `git diff --check` | **PASS** (CRLF warnings only) |
| Linter on touched files | **PASS** |

### Browser QA (guest, `vite preview` @ 127.0.0.1:4173)

| Test | Result |
|------|--------|
| Subject DocumentCard Download → sign-in | **PASS** — `/signin?next=%2Fsubject%2Fyear1%2F1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` |
| Guest control label | **PASS** — accessible name “Sign in to download” |
| Questions page Download (after auth settle) | **PASS** — “Sign in to download” |
| Auth loading state | **PASS** — disabled “Checking sign-in before download” |
| Preview without login | **PASS** — modal opens for guest |
| Modal Open PDF ungated | **PASS** |
| Modal Download gated | **PASS** — `/signin?next=%2Fquestions%2Fguaranteed` |
| Search Download gated | **PASS** — “Sign in to download” on `/search?q=python` |
| Browse subjects ungated | **PASS** |

### Not exercised with live credentials in this phase

| Test | Notes |
|------|-------|
| Email/password end-to-end return | Relies on existing SignIn `?next=` (unchanged logic) |
| Google Sign-In end-to-end return | Relies on existing Google + `safeNext` (unchanged) |
| Authenticated Drive download click | Code path verified; needs signed-in session for runtime click |
| Post-login toast | Needs signed-in return after a gated Download click |

---

## 6. Security limitations (honest)

- This is a **frontend UX gate only**, same class as `ProtectedRoute`.
- Public Google Drive `downloadUrl` / file IDs remain in the client data and Open/Preview flows.
- Anyone with the Drive URL can fetch the file outside the gated button.
- **Do not claim** that requiring sign-in on Download protects PDF content.
- Real enforcement would need private Drive ACLs + server-mediated downloads — out of scope; URLs and storage permissions were not changed.

---

## 7. Remaining issues / follow-ups

1. **Authenticated runtime click** — confirm in a signed-in session that Download opens Drive and fires `data-doc-action="download"` once.
2. **Post-login toast** — depends on `sessionStorage` availability; if blocked, return still works via `?next=` without the reminder toast.
3. **Modal state** — after redirect the preview modal is closed (expected); student can Preview again.

---

## Restrictions honored

No packages installed; no Firebase/Drive URL changes; no commit, push, or deploy; unrelated untracked reports/screenshots left untouched.

---

## Final status

**IMPLEMENTATION COMPLETE**
