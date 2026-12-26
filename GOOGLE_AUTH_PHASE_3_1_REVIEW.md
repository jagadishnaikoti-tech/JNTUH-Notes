# GOOGLE_AUTH_PHASE_3_1_REVIEW.md

## Scope
Focused security review of the Phase 3 Google Sign-In implementation (no broad refactor, no admin/rules/CSP/UI redesign changes).

Reviewed files:
- `src/lib/userAuth.js`
- `src/context/AuthContext.jsx`
- `src/pages/SignIn.jsx`
- `src/pages/SignUp.jsx`
- `src/components/AuthForm.jsx`

## Findings

### 1) Credential storage (pass)
- Google credential is never stored in `localStorage`, `sessionStorage`, URL params, or Firestore.
- Pending link credential/email is stored only in React memory state (`AuthContext.pendingGoogleLink`).
- `sessionStorage` is used only for the non-sensitive redirect `next` path (`jntuh_google_redirect_next`) during blocked-popup redirect fallback; value is validated with `safeNext()` before storing/using.

### 2) Pending credential clearing (pass)
- Cleared on successful Google sign-in (no link needed).
- Cleared on successful password-link completion.
- Cleared on link failure (error rethrown after clear).
- Cleared on sign-out.
- Cleared when user signs into a different password account than the pending email.
- Cleared implicitly on page refresh/close because it is memory-only (abandoned flow).
- Stale redirect-next (non-credential) is cleared on redirect-result resolution/no-result/error.

### 3) Wrong password cannot link (pass)
- Linking runs only after `signInStudent()` succeeds (Firebase password authentication succeeds).
- If password sign-in fails, no link attempt occurs.

### 4) Linking uses current authenticated user / preserves UID (pass)
- `linkGoogleCredential()` calls Firebase `linkWithCredential(user, pendingCredential)` using the authenticated user returned by password sign-in.
- No new auth account is created during linking; original UID is preserved.
- Email guard: link attempted only when pending email matches the signed-in user's email (prevents linking to a different signed-in account).

### 5) Repeated-click protection (pass)
- Sign-in/sign-up pages gate handlers with `submitting`/`googleSubmitting` checks and disable buttons while in flight.
- Google and email/password actions are mutually disabled during processing.

### 6) Popup cancellation / blocked fallback (pass)
- Popup cancellation/blocked/unauthorized-domain/conflict errors mapped to friendly messages.
- `auth/popup-blocked` and `auth/operation-not-supported-in-this-environment` fall back to `signInWithRedirect`.
- Redirect result is resolved on app load (`resolveGoogleRedirect()` / `getRedirectResult()`).

### 7) Redirect fallback `next` preservation (fixed)
- Previous implementation did not preserve original `next` across redirect.
- Fixed by storing validated `safeNext(next)` in sessionStorage before redirect and consuming it after successful redirect result; then `window.location.assign(next)`.
- No open redirect: stored and consumed values pass through `safeNext()` (same-origin absolute path only, rejects `//`, backslashes, control chars).

### 8) Interrupted/expired linking attempt safety (pass)
- Pending Google credential is memory-only; refresh/close discards it.
- Link attempt only occurs for the specific pending credential returned by Firebase conflict and only after password auth for matching email.
- A different Google account cannot be linked accidentally after interruption because no pending credential survives reload and no credential is accepted from URL/storage.

### 9) Existing email/password auth unchanged (pass/code-verified)
- `signUpStudent`, `signInStudent`, `sendPasswordReset`, validation, `safeNext`, and email/password UI flows remain intact.
- Build passes.

### 10) Admin auth/authorization untouched (pass)
- No changes to `src/lib/adminAuth.js`, admin context/guard/pages, or rules.

## Issues fixed
1. **Redirect fallback lost original `next` destination** — fixed.
   - Added validated redirect-next storage/consume helpers in `src/lib/userAuth.js`.
   - `signInWithGoogle({next})` stores safe next before redirect fallback.
   - `AuthContext` consumes safe next after redirect sign-in result and navigates.
   - Stale redirect-next cleared when no redirect result or on error.

## Files changed (this review)
- `src/lib/userAuth.js`
- `src/context/AuthContext.jsx`
- `src/pages/SignIn.jsx`
- `src/pages/SignUp.jsx`
- `GOOGLE_AUTH_PHASE_3_1_REVIEW.md` (this report)

No changes to `AuthForm.jsx`, Firestore rules, admin files, `vercel.json`, or unrelated UI.

## Security review results
- **Credential storage:** PASS (memory-only for credential; no localStorage/sessionStorage/URL/Firestore).
- **Pending-link cleanup:** PASS (success/failure/sign-out/mismatch/refresh abandonment).
- **Wrong-password linking:** PASS.
- **UID-preserving link target:** PASS.
- **Double-submit protection:** PASS.
- **Popup blocked/cancelled handling:** PASS.
- **Safe redirect-next preservation:** PASS (fixed).
- **Interrupted/expired linking safety:** PASS (code-level).

## Build/test results
- `npm run build`: **PASS** (✓ built in 18.98s; `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`)
- Automated tests: **not available/run** (no configured relevant test script).

## Remaining limitations
- No live Firebase/Google browser test executed in this environment (real popup/redirect, conflict+link, mobile blocked popup, production domain).
- Redirect fallback preserves `next` via sessionStorage (non-secret) and uses full-page `window.location.assign` after redirect result; acceptable but should be validated on deployed domain/mobile.
- Firestore `users/{uid}` self-write rule mismatch remains (from Phase 1); profile writes are still best-effort and were not changed.
- Abandoned in-app pending-link state (no refresh/navigation away) remains in memory until cleared by a handled action; credential is not persisted.
