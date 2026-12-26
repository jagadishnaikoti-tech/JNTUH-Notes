# GOOGLE_AUTH_PHASE_7_REPORT.md

## Date
2026-12-17

## Scope
Focused cleanup before deployment. No commit, push, deploy, Firebase configuration change, Firestore rule change, admin auth change, UI redesign, or unrelated file change performed.

## Files modified
- `src/lib/userAuth.js`
- `src/context/AuthContext.jsx`
- `src/pages/SignIn.jsx`
- `src/pages/SignUp.jsx`

No changes in this phase to:
- `src/components/AuthForm.jsx`
- `src/styles/auth.css`
- `src/lib/firebase.js`
- `src/lib/adminAuth.js`
- admin context/route components
- `firestore.rules` / `firestore.staging.rules`
- `vercel.json`
- `.env.local` / `.env.example`

New report file: `GOOGLE_AUTH_PHASE_7_REPORT.md`.

## Changes made

### 1) Contextual Firebase error handling
- Split user-facing messages into:
  - `AUTH_ERROR_MESSAGES` — original email/password wording.
  - `GOOGLE_AUTH_ERROR_MESSAGES` — Google-specific wording.
- `authErrorMessage(err, context = "password")` now selects Google wording only when the caller passes `"google"`.
- `auth/operation-not-allowed` now maps as follows:
  - Google context: **"Google sign-in is not available for this site right now."**
  - Password context (unchanged): **"Email and password sign-in is not enabled for this site."**
- Updated Google catch paths in `SignIn.jsx` and `SignUp.jsx` to call `authErrorMessage(err, "google")`.
- Password sign-in with a pending Google link uses Google context only for link failures; ordinary password failures keep the original password wording.
- Unknown Firebase codes and non-Firebase errors fall back to the generic message; raw `err.message` is no longer shown to users.
- No internal Firebase details, Firebase codes, tokens, keys, or credential values are exposed in the new messages.

### 2) `src/lib/userAuth.js` cleanup
Compared the original email/password implementation (`HEAD`) with the Google-phase version and restored unrelated behavior:

- Restored `isAuthAvailable()` export.
- Restored original `passwordStrength()` scoring, including the 12-character bonus.
- Restored original email/password messages and generic fallback behavior.
- Restored `auth/unconfigured` error code when Firebase is not configured.
- Restored sign-up order: display name update → verification email → best-effort profile document.
- Restored silent best-effort profile creation during sign-up.
- Restored original sign-in persistence behavior and password-reset behavior.
- Restored `resendVerificationEmail()` no-op behavior when Firebase/user is unavailable.
- Restored `reloadStudent()` to simply reload and return the existing user object.
- Restored `updateStudentDisplayName()` original behavior (no added empty-name check or extra `ensureUserProfile()` call).
- Restored `observeStudentAuth()` statuses: `unconfigured`, `signed-in`, `signed-out`.
- Restored `safeNext()` default fallback to `/` while keeping the stronger path validation added during Google redirect work.

### 3) Google Sign-In preserved
- `GoogleAuthProvider` initialization and `prompt: "select_account"` preserved.
- Popup-first Google sign-in preserved.
- New/returning Google account behavior preserved.
- Same-email conflict still throws `GoogleLinkRequiredError` with a memory-only pending credential.
- Linking still requires successful password sign-in first and still calls `linkWithCredential()` on the signed-in user, preserving the original UID.
- Popup-blocked fallback still uses `signInWithRedirect()`.
- Redirect `next` still uses `safeNext()` and is stored in `sessionStorage` only as a validated path.
- `resolveGoogleRedirect()` still consumes the redirect result and navigates to the validated `next`.
- No credentials are stored in localStorage, sessionStorage, Firestore, or URLs.

### 4) `AuthContext.jsx` behavior restored while keeping Google features
- Restored original public auth status semantics and `configured` calculation.
- Restored original `loading` context value.
- Restored original display-name/initial fallback behavior.
- Restored original best-effort profile loading guard and catch behavior.
- Preserved pending Google credential state, safe email-matched linking, Google redirect resolution, and sign-out clearing of pending credentials.

### 5) Text artifacts restored
- Fixed corrupted loading ellipsis text in `SignIn.jsx` and `SignUp.jsx`.
- Restored the original em dash in the `SignUp.jsx` subtitle.
- No layout/CSS/UI redesign performed.

## Test results

### Build
`npm run build`: **PASS**
- `✓ built in 11.45s`
- `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

### Diff / static checks
- `git diff --check`: **PASS** (only existing LF/CRLF warnings from Git).
- `git diff --name-only`: only the 6 existing Google-auth files remain modified; Phase 7 changed 4 of them.
- No changes to admin auth, Firestore rules, Firebase config, Vercel config, or environment files.
- No `console.log`, `debugger`, API keys, service-account data, private keys, tokens, or secrets introduced in the changed files.
- No corrupted text artifacts remain in the changed auth files.

Pre-existing, unrelated matches remain in `src/lib/analytics.js` (`console.debug`) and `src/lib/ingest.js` (secret-redaction regex); neither was modified.

### Error-mapping behavior check
Checked in-browser against the current source module:

| Input | Result |
|---|---|
| `authErrorMessage({code: "auth/operation-not-allowed"}, "google")` | `Google sign-in is not available for this site right now.` |
| `authErrorMessage({code: "auth/operation-not-allowed"})` | `Email and password sign-in is not enabled for this site.` |
| `authErrorMessage({code: "auth/unauthorized-domain"}, "google")` | `Google sign-in is not available on this site address right now.` |
| `authErrorMessage({code: "auth/unauthorized-domain"})` | `This domain is not authorised for sign-in in Firebase.` |
| `authErrorMessage({code: "auth/some-new-code"})` | `Something went wrong. Please try again.` |
| `authErrorMessage({message: "internal backend detail"})` | `Something went wrong. Please try again.` |
| `passwordStrength("Abcdefghijkl1!")` | `{ score: 4, label: "Strong" }` |
| `safeNext("//evil.example")` | `/` |
| `safeNext("/account?tab=profile#x")` | `/account?tab=profile#x` |

### Live Google flow note
The Phase 6 manual Google tests (new account, returning account, same-email password linking) were accepted as passed. This cleanup phase did not repeat those tests with real Google accounts. An automated popup attempt opened the real Google OAuth page, so it was stopped without entering credentials; no credentials or OAuth tokens were recorded.

## Remaining risks
- Local Firebase project still has Google provider disabled according to `GOOGLE_AUTH_ERROR_DIAGNOSIS.md`; the new message is correct but sign-in will still fail there until the provider is enabled in Firebase Console.
- Production behavior (Google provider enabled, Authorized Domains, CSP console, redirect fallback, admin smoke test) remains unverified until deployment/approval.
- Firestore `users/{uid}` self-write mismatch remains unchanged by design; profile writes remain best-effort.
- No commit, push, or deploy performed.
