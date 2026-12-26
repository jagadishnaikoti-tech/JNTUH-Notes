# PDF Download Authentication — Phase 1 Audit (Read Only)

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Objective:** Require sign-in / sign-up before downloading PDFs, reusing existing Firebase Auth  
**Mode:** READ ONLY — no source, package, Firebase, commit, push, or deploy changes

---

## Verdict

### **READY FOR IMPLEMENTATION**

All labeled Download actions are concentrated in four UI surfaces that share the same Drive `downloadUrl` shape. Existing student Auth (`AuthContext`, `?next=` + `safeNext`, Google popup/redirect) already supports return-after-login without modifying authentication modules. Gating must be treated as a **frontend UX policy**, not file security: public Google Drive download URLs remain reachable outside the app.

---

## 1. All PDF download entry points

### 1.1 Labeled “Download” controls (must gate)

| # | Location | Mechanism | Reach |
|---|----------|-----------|-------|
| 1 | `src/components/DocumentCard.jsx` | `<a href={file.downloadUrl} data-doc-action="download">` | **Subject pages (all years)** via `FileTree` → `SubjectPage` |
| 2 | `src/pages/SearchPage.jsx` (`ResultRow`) | `<a href={record.downloadUrl} data-doc-action="download">` | Search document results |
| 3 | `src/pages/QuestionsPage.jsx` (`QuestionSetRow`) | `<a href={item.downloadUrl} data-doc-action="download">` | Guaranteed / short question sets |
| 4 | `src/components/PdfViewer.jsx` | `<a href={downloadUrl} data-doc-action="download">` | Modal toolbar (Subject / Search / Questions previews) |

URL shape (unchanged):  
`https://drive.google.com/uc?export=download&id={fileId}`

Analytics: all four use `data-doc-action="download"`; `PdfClickTracker` also infers download from `export=download` in `href`.

### 1.2 Related links that are **not** Download buttons (out of gate by product rule)

| Location | Behavior | Gate? |
|----------|----------|-------|
| DocumentCard / Search / Questions **Open** / title links | Drive `/view` (`file.url`) | **No** — browsing / Open remains free |
| PdfViewer **Open PDF** | `file.url` | **No** |
| PdfViewer **Preview** iframe | `/preview` embed | **No** |
| Search result primary `<a href={url \|\| downloadUrl}>` | Prefer open; downloadUrl only as fallback | Prefer leave ungated; if `downloadUrl` is used as sole href for rare rows, treat as open intent |
| `SiteMap.jsx` question-set `href: set.url \|\| set.downloadUrl` | External Drive link (view preferred) | **No** (not labeled Download) |

### 1.3 Not in scope

- Admin PDF activity dashboards (metrics only).
- Firebase Storage (study PDFs are **not** there; data is `resources.json` + public Drive).

---

## 2. Existing authentication architecture

### 2.1 Stack (reuse — do not fork)

| Piece | Role |
|-------|------|
| Firebase Authentication | Email/password + Google |
| `src/context/AuthContext.jsx` | Public student session: `status`, `isAuthenticated`, `signIn`, `signUp`, `signInWithGoogle`, … |
| `src/lib/userAuth.js` | Auth SDK wrappers + **`safeNext()`** for post-login redirects |
| `src/pages/SignIn.jsx` / `SignUp.jsx` | Existing UI; already honor `?next=` |
| `src/components/ProtectedRoute.jsx` | UX guard for `/account` only; preserves `?next=` |
| `AuthProvider` in `App.jsx` | Wraps public routes |

### 2.2 How authenticated state is accessed

```js
const { isAuthenticated, status, loading } = useAuth();
// isAuthenticated === (status === "signed-in")
```

### 2.3 How unauthenticated users are sent to sign-in today

`ProtectedRoute` (currently **only** `/account`):

```js
const next = encodeURIComponent(location.pathname + location.search);
return <Navigate to={`/signin?next=${next}`} replace />;
```

Sign-in / sign-up pages:

```js
const next = safeNext(params.get("next"), "/account");
// after success → navigate(next, { replace: true })
// Google popup → same; Google redirect → sessionStorage key via storeGoogleRedirectNext(next)
```

`safeNext` rejects open redirects (must be same-origin absolute path, no `//`, no `\`).

### 2.4 Return destinations & Google

| Flow | Preserves destination? |
|------|------------------------|
| Email/password sign-in | Yes — `?next=` |
| Email/password sign-up | Yes — `?next=` |
| Google popup | Yes — navigates to `next` after success |
| Google redirect (popup blocked) | Yes — `sessionStorage` `jntuh_google_redirect_next` via `safeNext` |

**Conclusion:** Existing auth can return the student to the page where Download was clicked **without modifying** `AuthContext.jsx`, `userAuth.js`, Google Sign-In internals, or Firebase config. Phase 2 should only **call** these APIs from download UI.

---

## 3. Proposed behavior (product)

| Capability | Guest | Signed-in student |
|------------|-------|-------------------|
| Browse subjects / search / questions | Yes | Yes |
| Preview PDF (modal) | Yes | Yes |
| Open PDF (Drive view) | Yes | Yes |
| Download PDF | **No** | Yes |

### 3.1 Guest clicks Download

1. Prevent navigation to the Drive download URL.
2. Send them to the **existing** `/signin` (with link to `/signup`), carrying `?next=` = current path + search (validated by `safeNext`).
3. Optionally store a **download intent** in `sessionStorage` (path + `fileId` + title) for post-login UX — not a security token.

### 3.2 After successful authentication

1. Return to `next` (original page / subject / search / questions).
2. **Do not auto-trigger** the Drive download (avoids popup blockers, double analytics events, and “download before auth confirmed” races).
3. If intent was stored: show a short toast / banner (“You’re signed in. Tap Download again to save the file.”) and clear the intent after one dismiss or successful authenticated click.
4. If the modal was open before redirect, it will be closed on full navigation — acceptable; student can Preview again. Prefer **not** to encode complex modal state in `next` unless a later phase adds a safe query flag.

### 3.3 Authenticated Download

Keep current `<a href={downloadUrl} target="_blank" rel="noopener noreferrer" data-doc-action="download">` behavior (or equivalent button that opens the same URL once).

---

## 4. Recommended reusable implementation

**Do not** sprinkle ad-hoc auth checks in four places with divergent UX.

### 4.1 Shared control (preferred)

Add something like `src/components/AuthDownloadLink.jsx` (name flexible):

- Props: `href` / `downloadUrl`, `fileId`, `title`, `className`, children, optional analytics attrs.
- Uses `useAuth()` + `useLocation()` + `useNavigate()` (or `<Link>` / `Navigate`).
- If `status === "loading"`: disable or show inert control (avoid flash-open of Drive).
- If authenticated: render normal download anchor (current markup).
- If guest: render button/link that on click:
  - `preventDefault` / no Drive href,
  - optionally `sessionStorage.setItem("jntuh_pending_download", JSON.stringify({…}))`,
  - `navigate(\`/signin?next=${encodeURIComponent(pathname + search)}\`)`.
- Sign-up path: Sign-in page already links to Sign-up; pass the same `next` when linking to `/signup?next=…`.

### 4.2 Wire-in points (only download UIs)

1. `DocumentCard.jsx` — replace Download `<a>`.
2. `SearchPage.jsx` — ResultRow Download.
3. `QuestionsPage.jsx` — QuestionSetRow Download.
4. `PdfViewer.jsx` — modal Download.

### 4.3 Copy updates (honest product text)

Current marketing contradicts the new rule:

- `SignUp.jsx` subtitle: “Reading and downloading notes never requires an account…”
- `PrivacyPolicy.jsx`: guests may download without authenticating

Update those (and any similar Terms copy) in the implementation phase so the product promise matches gating. **Do not** change Firebase or Drive permissions as part of that.

### 4.4 Analytics

Keep `data-doc-action="download"` on the authenticated control. For guest “Download → Sign in” clicks, either:

- omit download tracking until real Drive click, or  
- track a separate intent (only if product wants funnel metrics) — default recommendation: **do not** fire `download` until the authenticated Drive click.

---

## 5. Return-after-login strategy

| Step | Mechanism |
|------|-----------|
| Capture destination | `location.pathname + location.search` → `?next=` (same as `ProtectedRoute`) |
| Validate | Existing `safeNext` on SignIn / SignUp / Google redirect |
| Google redirect | Pass `{ next }` into `signInWithGoogle({ next })` (already supported) |
| Resume download | Intent in `sessionStorage` + user confirms with a second Download click (no auto-download) |
| Modal state | Not required for v1; page return is enough |

Query params on `next` should remain path/search only (hashes optional via `safeNext`). Do **not** put raw Drive URLs into `next` (unnecessary and noisy).

---

## 6. Security assessment (honest limitations)

### 6.1 What this change **is**

- A **client-side UX gate**: hide/disable/intercept Download until Firebase reports a signed-in student.
- Consistent with how `ProtectedRoute` is already documented: *“UX guard only… not a security boundary.”*

### 6.2 What this change **is not**

- It does **not** secure public Google Drive files.
- Anyone with the `downloadUrl` / `fileId` (from `resources.json`, DevTools, shared links, Site Map, Open/Preview flows, or prior knowledge) can still fetch the file **outside** the gated button.
- Preview and Open deliberately remain available to guests; those paths expose the same Drive ids.

### 6.3 What would be required for real enforcement

| Approach | Notes |
|----------|-------|
| Make Drive files private + server-mediated download | Requires Drive ACL changes, backend auth, signed URLs — **out of scope**; audit forbids changing resource URLs / storage permissions |
| Hide URLs only in the UI | Trivial to bypass |
| Firebase Storage rules | Study PDFs are not in Firebase Storage |

**Do not claim** that requiring sign-in on the Download button protects the PDF content. Frame the feature as: *encourage accounts / measure engaged students / align product policy*, not DRM.

---

## 7. Exact files expected to change (implementation phase)

### Expected code

| File | Change |
|------|--------|
| `src/components/AuthDownloadLink.jsx` (new) | Shared gated Download control + optional intent helpers |
| `src/components/DocumentCard.jsx` | Use shared control |
| `src/pages/SearchPage.jsx` | Use shared control in ResultRow |
| `src/pages/QuestionsPage.jsx` | Use shared control in QuestionSetRow |
| `src/components/PdfViewer.jsx` | Use shared control in toolbar |
| Optional tiny util colocated with the new component | `sessionStorage` intent get/set/clear |

### Likely copy-only

| File | Change |
|------|--------|
| `src/pages/SignUp.jsx` | Subtitle: download requires account |
| `src/pages/PrivacyPolicy.jsx` | Guest download wording |
| Possibly Terms / Home marketing lines if they repeat the old promise | Align copy |

### Must **not** change (per restrictions / reuse)

- `AuthContext.jsx`, `userAuth.js`, Google Sign-In implementation  
- Firebase configuration / Firestore rules  
- `resources.json` / Drive URLs / storage architecture  
- Preview / Open behavior  

---

## 8. Test plan (for Phase 2+)

### Guest

1. Subject page Download → lands on `/signin?next=…` (encoded subject path).  
2. Search Download → same with `/search?q=…`.  
3. Questions Download → same with `/questions/…`.  
4. Modal Download → same; after return, modal may be closed (OK).  
5. Preview and Open still work without auth.  
6. Browse years/subjects unrestricted.

### Auth flows

7. Email sign-in with `?next=` → returns to original page; no auto-download.  
8. Sign-up with same `next` → returns correctly.  
9. Google popup → returns to `next`.  
10. Google redirect fallback → `sessionStorage` next restored.  
11. Malicious `?next=https://evil.com` → rejected by `safeNext` (falls back).

### Authenticated

12. Download opens Drive `uc?export=download` in a new tab.  
13. `data-doc-action="download"` still tracked once per real click.  
14. Loading auth state does not briefly expose ungated href (no flash).

### Regression

15. PdfViewer Open PDF / Preview unchanged.  
16. Card Open unchanged.  
17. Account `ProtectedRoute` still works.  
18. No new packages; build passes.

### Security honesty check

19. Confirm report / QA notes still state Drive URLs are public; gating is UX-only.

---

## 9. Clarifications (resolved by proposed defaults)

| Question | Default if implementing without further product input |
|----------|--------------------------------------------------------|
| Auto-download after login? | **No** — prompt to click Download again |
| Gate Site Map Drive links? | **No** — not labeled Download |
| Gate Search title link when only `downloadUrl` exists? | **No** — treat as Open fallback |
| Guest Download → Sign in or Sign up first? | **Sign in** page (existing), with link to Sign up preserving `next` |

---

## Restrictions honored

Read-only audit; no source edits; no packages; no Firebase / Google Sign-In changes; no commit, push, or deploy.

---

## Final status

**READY FOR IMPLEMENTATION**
