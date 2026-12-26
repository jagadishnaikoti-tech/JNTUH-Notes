# PDF Download Authentication — Phase 3 QA Report

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Reference:** `PDF_DOWNLOAD_AUTH_PHASE_2_REPORT.md`  
**Environment:** Local `vite preview` @ `http://127.0.0.1:4173/`  
**Mode:** READ ONLY — no source, Firebase, commit, push, or deploy changes  
**Screenshots:** `PDF_DOWNLOAD_AUTH_PHASE_3_SCREENSHOTS/`

---

## Verdict

### **PASS WITH ISSUES**

Guest gating, Preview/Open regression, return-destination encoding, and `safeNext` rejection of unsafe external `next` values all **PASS**.  

Email/password end-to-end, Google Sign-In end-to-end, authenticated Download on all four surfaces, post-login toast, and sign-out re-gating are **BLOCKED** — no authorized test student credentials were available in this session (and credentials must not appear in screenshots/reports).

---

## 1. Guest testing (signed out)

| # | Surface | Download → `/signin?next=…` | Return destination | No pre-auth Drive download | Result |
|---|---------|-----------------------------|--------------------|----------------------------|--------|
| 1 | DocumentCard (PPS subject) | Yes | `/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` | Guest href is `/signin?…`, not `export=download` | **PASS** |
| 2 | Search (`?q=UNIT-1`) | Yes | `/search?q=UNIT-1` (encoded as `%2Fsearch%3Fq%3DUNIT-1`) | Same | **PASS** |
| 3 | Questions (`/questions/guaranteed`) | Yes | `/questions/guaranteed` | Same | **PASS** |
| 4 | PdfViewer modal (from Questions + Subject) | Yes | Page path of opener (`/questions/guaranteed` or subject path) | Same; `data-doc-action="download"` absent while guest | **PASS** |

**Evidence:**  
`01-guest-documentcard-gated.png`, `02-guest-documentcard-signin-next.png`,  
`03-guest-search-gated.png`, `04-guest-search-signin-next.png`,  
`05-guest-questions-gated.png`,  
`06-guest-preview-modal.png`, `07-guest-modal-download-signin.png`

**Notes**
- Guest Download accessible name: “Sign in to download”.
- During auth `loading`, controls show disabled “Checking sign-in before download” (no Drive href flash) — observed on Questions and Subject reloads.
- Pending intent stored in `sessionStorage` key `jntuh_pending_download` on guest Download click (verified via CDP after DocumentCard click).

---

## 2. Preview and Open regression (signed out)

| Test | Result | Notes |
|------|--------|-------|
| Preview PDF (DocumentCard) | **PASS** | Modal opens; Drive `/preview` iframe loads |
| Preview PDF (Questions) | **PASS** | Modal opens with question-set PDF content visible |
| Scroll through preview | **PASS** | Preview content/scrollbar visible (e.g. multi-page C notes: page indicator in Drive chrome) |
| Open / Open PDF without login | **PASS** | `data-doc-action="open"` → Drive `/view` URLs; not gated |
| Modal Download still gated while preview open | **PASS** | Modal Download → `/signin?next=…` |

**Evidence:** `06-guest-preview-modal.png`, `08-guest-documentcard-preview-open.png`

---

## 3. Email/password authentication

| Step | Result |
|------|--------|
| Click Download while signed out | **PASS** (covered in §1) |
| Sign in with authorized test student account | **BLOCKED** — no test credentials provided/available |
| Return to original page | **BLOCKED** |
| No automatic download | **BLOCKED** |
| Second Download click succeeds | **BLOCKED** |

UI presence only: Sign-in form (email/password) and Google button render on `/signin?next=…` (**PASS** as smoke).  
Sign-in page “Create an account” preserves next: `/signup?next=%2Fquestions%2Fguaranteed` (**PASS**).

---

## 4. Google Sign-In

| Step | Result |
|------|--------|
| Full Google Sign-In after gated Download | **BLOCKED** — interactive Google account / authorized test account required |
| Return destination preserved | **BLOCKED** (runtime); code path unchanged per Phase 2 |
| No automatic download | **BLOCKED** |
| Second Download click works | **BLOCKED** |

“Continue with Google” control is present on the sign-in page reached from Download (**PASS** as UI smoke only).

---

## 5. Authenticated user testing

| Surface | Authenticated Download | No unnecessary redirect | Result |
|---------|------------------------|-------------------------|--------|
| DocumentCard | — | — | **BLOCKED** |
| Search | — | — | **BLOCKED** |
| Questions | — | — | **BLOCKED** |
| PdfViewer modal | — | — | **BLOCKED** |

Requires signed-in session. Guest path confirms redirects only when unauthenticated.

---

## 6. Security and edge cases

| Check | Result | Notes |
|-------|--------|-------|
| Missing `next` (`/signin`) | **PASS** | Auth-alt resolves to `/signup?next=%2Faccount` (default fallback) |
| Unsafe external `next` (`https://evil.com/phish`) | **PASS** | `safeNext` rejects; Create account link becomes `/signup?next=%2Faccount` |
| Protocol-relative / `javascript:` next (unit of `safeNext`) | **PASS** | Falls back to `/account` |
| Valid path+search next | **PASS** | `/search?q=UNIT-1` preserved |
| Refresh after sign-in | **BLOCKED** | Needs authenticated session |
| Repeated Download clicks (guest) | **PASS** | Repeated guest clicks only navigate to sign-in; no Drive download |
| Duplicate downloads | **PASS** (guest) / **BLOCKED** (auth) | Guest cannot start Drive download via gated control |
| Sign-out removes download permission | **BLOCKED** | Needs sign-in then sign-out |
| Public Drive URLs still reachable outside gated button | **PASS** (honesty) | Open/Preview still expose Drive file IDs; guest Download buttons do **not** expose `export=download` href in the DOM, but this remains UX-only — files stay public on Drive |

**Evidence:** `10-edge-unsafe-next-rejected.png` (URL bar / page loaded with evil `next`; resolved signup next = `/account`)

---

## 7. Regression checks

| Check | Result |
|-------|--------|
| Subject / year pages still work | **PASS** — `/year/1` lists subjects (`09-regression-year-subjects.png`) |
| Search still works | **PASS** — results for `UNIT-1` / `python` |
| Questions still work | **PASS** — guaranteed sets list + preview |
| PDF preview modal still works | **PASS** |
| Email/password + Google UI unaffected | **PASS** — sign-in page loads with both options |
| Browser console — no new app errors | **PASS** *with note* — no app-level failures observed during guest flows; Drive iframe may emit unrelated cross-origin noise |

---

## 8. Screenshot index

| File | What it shows |
|------|----------------|
| `01-guest-documentcard-gated.png` | Subject DocumentCard guest state |
| `02-guest-documentcard-signin-next.png` | Sign-in after DocumentCard Download |
| `03-guest-search-gated.png` | Search results guest Download |
| `04-guest-search-signin-next.png` | Sign-in with `next=/search?q=UNIT-1` |
| `05-guest-questions-gated.png` | Questions page guest state |
| `06-guest-preview-modal.png` | Modal preview + gated Download |
| `07-guest-modal-download-signin.png` | Sign-in after modal Download |
| `08-guest-documentcard-preview-open.png` | Subject preview modal (Open ungated, Download gated) |
| `09-regression-year-subjects.png` | Year subjects regression |
| `10-edge-unsafe-next-rejected.png` | Sign-in loaded with unsafe `next` (rejected to `/account`) |

No student emails, passwords, or account identifiers appear in screenshots or this report.

---

## 9. Issues / blockers

1. **BLOCKED — authenticated matrix**  
   Email/password, Google, post-login toast, second Download, all-four authenticated Downloads, refresh-after-sign-in, and sign-out re-gating need an authorized test student account (not present in this QA environment).

2. **Known product limitation (not a FAIL)**  
   Website-level Download gate only. Public Google Drive Open/Preview URLs (and underlying file IDs) remain usable outside the gated Download button.

3. **Header “Create account”**  
   Header `/signup` does not carry `?next=` (pre-existing). In-page Sign-in ↔ Sign-up alt links **do** preserve `next` (**PASS** for the Download → Sign-in → Create account path).

---

## 10. Restrictions honored

Read-only testing; no source edits; no Firebase changes; no commit, push, or deploy.

---

## Final status

**PASS WITH ISSUES**
