# GOOGLE_AUTH_PHASE_1_AUDIT.md

## Status
- **Type:** READ-ONLY audit (no source/config/rules/UI changes made)
- **Date:** 2026-12-17
- **Scope:** Existing Firebase Authentication + Firestore user-profile implementation in `C:\Users\vijay\Downloads\New folder`

## Evidence boundary (verified vs assumption)
- **Verified:** Code in `src/lib/firebase.js`, `src/lib/userAuth.js`, `src/lib/userProfile.js`, `src/context/AuthContext.jsx`, `src/pages/SignIn.jsx`, `src/pages/SignUp.jsx`, `src/pages/ForgotPassword.jsx`, `src/pages/Account.jsx`, `src/components/ProtectedRoute.jsx`, `src/components/AuthNav.jsx`, `src/components/AuthForm.jsx`, `src/App.jsx`, `src/main.jsx`, `src/lib/adminAuth.js`, `src/components/admin/AdminAuthContext.jsx`, `src/components/admin/RequireAdmin.jsx`, `src/pages/admin/AdminLogin.jsx`, `src/pages/admin/AdminApp.jsx`, `firestore.rules`, `firebase.json`, `vercel.json`, `.env.example`, `package.json`, `scripts/set-admin.mjs`.
- **Assumption / not verified:** Live Firebase Console settings (enabled providers, authorized domains, email-enumeration protection, OAuth consent), deployed Firestore rules matching repo, deployed Vercel env vars, production behavior, and whether `users/{uid}` profile docs currently exist in production.

## 1. Existing authentication architecture

### Stack (verified)
- **Frontend:** React 18 + React Router (`src/main.jsx`, `src/App.jsx`).
- **Auth SDK:** Firebase JS SDK `firebase@^11.10.0` (`package.json`), loaded dynamically (`src/lib/firebase.js`).
- **Auth product:** Firebase Authentication (email/password for public students; email/password for admin login). No Google provider code exists (`grep` found no `GoogleAuthProvider`/popup/redirect/link calls).
- **Data:** Firestore (`users/{uid}` profile doc intended; analytics/channels/settings also in rules).
- **Hosting:** Vercel (`vercel.json` present; rewrite/CSP configured).

### High-level design (verified)
- Public student auth is isolated in `src/lib/userAuth.js` + `src/context/AuthContext.jsx` (`AuthProvider`) mounted in `src/App.jsx`.
- Admin auth is a separate system in `src/lib/adminAuth.js` + `src/components/admin/AdminAuthContext.jsx`, mounted only inside lazy-loaded `src/pages/admin/AdminApp.jsx`.
- Admin authorization is **not** based on Firestore user docs; it is based on Firebase Auth custom claim `admin === true` (`src/lib/adminAuth.js`, `src/components/admin/RequireAdmin.jsx`, `firestore.rules`, `scripts/set-admin.mjs`).
- Public/student route protection is a UX-only client guard (`src/components/ProtectedRoute.jsx`); it checks AuthContext state, not claims/roles.

## 2. Relevant files and their responsibilities

| File | Responsibility (verified) |
|---|---|
| `src/lib/firebase.js` | Reads `VITE_FIREBASE_*` config; dynamic imports for `firebase/app`, `firebase/auth`, `firebase/firestore`, `firebase/analytics`; exports `isFirebaseConfigured`, `getFirebaseApp`, `loadAuth`, `loadFirestore`, etc. No secrets hardcoded. |
| `src/lib/userAuth.js` | Public student auth API: validation (`isValidEmail`, `passwordStrength`, `MIN_PASSWORD_LENGTH`), friendly error mapping, `signUpStudent`, `signInStudent`, `signOutStudent`, `sendPasswordReset`, `updateStudentDisplayName`, `resendVerificationEmail`, `reloadStudent`, `observeStudentAuth`, `safeNext`. |
| `src/lib/userProfile.js` | Firestore `users/{uid}` best-effort read/write: `loadUserProfile`, `ensureUserProfile`, `updateUserProfile`. Never stores passwords/tokens/roles. All writes/reads swallow errors and warn. |
| `src/context/AuthContext.jsx` | Public `AuthProvider`/`useAuth`; subscribes to `observeStudentAuth`; loads profile on UID change; exposes `user/profile/displayName/initial/isAuthenticated/configured` + actions. |
| `src/components/AuthForm.jsx` | Shared auth UI primitives (`AuthPage`, `AuthInput`, `AuthMessage`, `AuthSubmit`) and styling hooks; no auth logic/provider calls. |
| `src/components/AuthNav.jsx` | Header/sidebar auth controls; shows sign-in/sign-up or account menu/sign-out based on `useAuth`; navigates to `/` after sign-out. |
| `src/components/ProtectedRoute.jsx` | Client-side guard for signed-in students; redirects unauthenticated to `/signin?next=...`; shows loading state. |
| `src/pages/SignIn.jsx` | Email/password sign-in form; `remember` checkbox; uses `safeNext`; redirects already-authenticated users. |
| `src/pages/SignUp.jsx` | Email/password registration form; name/email/password/confirm validation; password strength meter; redirects to `next` after success. |
| `src/pages/ForgotPassword.jsx` | Password reset email request; generic success message ("If an account exists..."). |
| `src/pages/Account.jsx` | Protected account page; shows profile/name/email/verified state/member-since; supports name update, resend verification, refresh verification, sign-out. |
| `src/App.jsx` | Mounts providers; public routes include `/signin`, `/signup`, `/forgot-password`, `/account` (protected); admin lazy-loaded under `/admin/*`. |
| `src/lib/adminAuth.js` | Admin email/password sign-in/sign-out, session persistence (default session), admin-claim check (`getIdTokenResult(user, true)`), auth observer with status states. |
| `src/components/admin/AdminAuthContext.jsx` | Admin auth context/provider (`useAdmin`). |
| `src/components/admin/RequireAdmin.jsx` | Admin route guard; allows only `status === "admin"`; redirects signed-out/forbidden to `/admin/login`. |
| `src/pages/admin/AdminLogin.jsx` | Admin email/password login page; signs out forbidden non-admin users. |
| `src/pages/admin/AdminApp.jsx` | Admin routes/layout; sets `noindex,nofollow` meta while mounted. |
| `scripts/set-admin.mjs` | Admin SDK script to grant/revoke `admin` custom claim by email. No service-account secret in repo. |
| `firestore.rules` | Security rules. Admin checks use custom claim. `users/{uid}` read own, write admin-only (see finding). Analytics/channels/settings rules present. |
| `firebase.json` | Points Firestore rules/indexes. |
| `vercel.json` | CSP/connect-src includes Firebase Auth/Firestore endpoints needed by current email/password flow; no Google OAuth domains. |
| `.env.example` | Documents required `VITE_FIREBASE_*` public config vars; warns against Admin SDK secrets in frontend. |

## 3. Current registration and login workflows

### 3.1 Email/password registration (verified)
Source: `src/pages/SignUp.jsx`, `src/lib/userAuth.js`, `src/lib/userProfile.js`.
1. User submits name/email/password/confirm.
2. Client validates: name required (2..80 chars), valid email, password >= 8, confirm matches.
3. `signUpStudent()` checks `isFirebaseConfigured`; creates Firebase Auth user via `createUserWithEmailAndPassword`.
4. Best-effort post-create steps (errors swallowed/logged, do not fail signup): `updateProfile` (displayName), `ensureUserProfile` (Firestore `users/{uid}`), `sendEmailVerification`.
5. On success, UI navigates to `safeNext(next, "/account")`.
6. Auth state is then observed by `onAuthStateChanged` in `AuthProvider`.

### 3.2 Email/password login (verified)
Source: `src/pages/SignIn.jsx`, `src/lib/userAuth.js`.
1. User submits email/password + "Keep me signed in" (default true).
2. Client validates email format and non-empty password.
3. `signInStudent()` sets persistence (`browserLocalPersistence` when remember=true, else `browserSessionPersistence`) then calls `signInWithEmailAndPassword`.
4. On success, navigates to `safeNext(next, "/account")`.
5. On failure, shows friendly mapped error; unknown errors map to generic "Incorrect email or password" (`DEFAULT_AUTH_ERROR`).

### 3.3 Forgot password (verified)
Source: `src/pages/ForgotPassword.jsx`, `src/lib/userAuth.js`.
- Calls `sendPasswordResetEmail`.
- For `auth/user-not-found`, returns silently (no error) to avoid account enumeration.
- UI shows same confirmation message for successful send path.

### 3.4 Auth state/persistence (verified)
- `AuthProvider` subscribes once via `observeStudentAuth()` (`onAuthStateChanged`).
- States: `loading` (initial), `ready` with `user` null or user object.
- `isAuthenticated` is `status === "ready" && !!user`.
- Persistence is explicitly set during sign-in (`local` or `session`). Signup does not set persistence explicitly (Firebase default applies; assumption: default local persistence unless changed by prior calls/config).
- No custom token storage; Firebase SDK manages auth persistence.

### 3.5 Logout (verified)
- Public logout: `signOutStudent()` calls Firebase `signOut`; `AuthNav` then navigates to `/` (`replace`); `ProtectedRoute` redirects protected pages to sign-in when unauthenticated.
- Admin logout: `signOutAdmin()` in `adminAuth.js`; `AdminLogin` also signs out forbidden signed-in non-admin users.

### 3.6 Protected route behavior (verified)
- `ProtectedRoute` waits for `status !== "loading"`, then redirects unauthenticated users to `/signin?next=<encoded current path+search>`.
- It is a UX guard only (commented as such); no role check.

### 3.7 Account/profile UI behavior (verified)
- `Account.jsx` expects an authenticated user (routed behind `ProtectedRoute`).
- Displays `displayName` from context (`user.displayName || profile.displayName || email local-part || "Student"`).
- Loads profile doc for display (`member since`) and name fallback.
- Name update calls `updateStudentDisplayName`: updates Firebase Auth profile then best-effort Firestore profile update.
- Email verification: shows resend/refresh controls when `user.emailVerified` is false; uses `sendEmailVerification` and `reload`.
- Sign-out button signs out and navigates to `/`.

## 4. User profile and role management

### 4.1 Profile data model (verified by code)
`src/lib/userProfile.js` writes/reads `users/{uid}` with:
- `displayName` (string, trimmed, max 120)
- `email` (string, max 200)
- `createdAt` (server timestamp, on create)
- `updatedAt` (server timestamp)

No passwords, tokens, roles, or admin flags are stored in profile docs.

### 4.2 Profile creation/update logic (verified)
- `ensureUserProfile(user, {displayName})`:
  - If doc missing: `setDoc` full initial doc.
  - If doc exists: only updates `displayName` when a non-empty new name differs; does not overwrite email/createdAt/other fields.
- `updateUserProfile(uid, {displayName})`: `setDoc(..., {merge:true})` with `displayName` + `updatedAt`.
- Both are best-effort (catch/log, return null/void) so auth flow is not blocked.

### 4.3 Role/admin privilege determination (verified)
- Admin is determined by Firebase Auth custom claim `admin === true`.
- `adminAuth.isAdminUser()` force-refreshes token (`getIdTokenResult(user, true)`).
- `AdminAuthContext` exposes `isAdmin` only when status is `admin`.
- `RequireAdmin` only renders admin routes for admin status; `signed-out`/`forbidden` redirect to `/admin/login`.
- Admin login signs out non-admin accounts that authenticate but lack claim.
- Firestore rules use same claim (`isAdmin()` helper).
- `scripts/set-admin.mjs` sets claim via Admin SDK; comments say account must re-sign-in/refresh token.

### 4.4 Important rules/code mismatch (verified)
- `src/lib/userProfile.js` comment says rules "restrict a student to their own document and to a whitelist of fields".
- Actual `firestore.rules` for `users/{uid}`: `allow read: if isSignedIn() && request.auth.uid == uid; allow write: if isAdmin();`
- **Impact:** signed-in students cannot create/update their own `users/{uid}` doc under current repo rules. Client code currently hides this by best-effort error handling.
- This means current profile persistence may be non-functional in deployments using these rules (assumption until production verified), but sign-in/sign-up UX still works because errors are swallowed.

## 5. Google authentication integration feasibility

### Overall feasibility (verified from architecture)
**Feasible with contained changes** if Firebase Console/provider/config are set up correctly. The codebase already has a central auth service (`userAuth.js`) and central auth state (`AuthContext`), which is the right integration point.

### What fits well (verified)
- `AuthProvider` already reacts to Firebase auth state via `onAuthStateChanged`, so Google sign-in users will be picked up automatically once signed in.
- `ProtectedRoute`, `Account`, `AuthNav` consume context and do not assume password provider.
- `safeNext()` exists and should be reused for post-auth redirects.
- Profile loading (`loadUserProfile`) is UID-based and provider-agnostic.
- Admin system is separate and claim-based; public Google sign-in would not affect admin claim checks.

### Integration points required (verified)
- `src/lib/firebase.js` / `src/lib/userAuth.js`: add Google provider + sign-in method (popup or redirect) using Firebase Auth SDK.
- `src/lib/userAuth.js`: expose a `signInWithGoogle()` (name TBD) and map Google-specific errors (`auth/popup-closed-by-user`, `auth/popup-blocked`, `auth/cancelled-popup-request`, `auth/account-exists-with-different-credential`, `auth/unauthorized-domain`, etc.).
- `src/context/AuthContext.jsx`: expose Google sign-in action.
- `src/pages/SignIn.jsx` and `src/pages/SignUp.jsx`: add Google button/UI and error handling (UI change; not done in this audit).
- `src/lib/userProfile.js` / signup flow: ensure profile handling works for Google users (displayName/photoURL/email may differ; email may be absent only in rare provider cases but Google usually provides it).
- `vercel.json` CSP may need review for Google OAuth flow (see risks).
- Firebase Console: enable Google provider and authorized domains (external config; not in repo).

## 6. Account linking and duplicate-account risks

### 6.1 Firebase behavior risks (assumptions based on Firebase defaults; must be validated in console/project settings)
- **New Google user:** `signInWithPopup/Redirect` will create/sign in a Firebase Auth user if no existing auth account is linked; UID will be new.
- **Existing Google user:** same Firebase user/UID signs in.
- **Existing email/password user signs in with Google using same email:** may fail with `auth/account-exists-with-different-credential` when email already exists with different provider and no automatic linking. This is a common UX/support issue.
- **Duplicate-account prevention:** Firebase Auth enforces uniqueness at auth-account level per provider linkage; app must handle linking/credential conflicts deliberately. Firestore profile is keyed by UID, so a duplicate auth account would create a separate profile doc unless prevented.

### 6.2 Current codebase risks/gaps (verified)
- No account-linking code exists.
- No handling for `auth/account-exists-with-different-credential`.
- No handling for popup-blocked/cancelled/unauthorized-domain errors.
- `ensureUserProfile()` creates profile when missing by UID only; it does not detect duplicate logical users across auth accounts.
- `ensureUserProfile()` does not store provider info; no schema for linked providers.
- Current `users` write path is likely blocked by Firestore rules (admin-only write), so Google sign-in profile auto-create may also fail silently unless rules are redesigned safely.
- `SignUp.jsx` always creates email/password account; adding "Continue with Google" requires clear UX to avoid accidental duplicate flows.

### 6.3 Safe handling recommendation (planning, not implemented)
- Decide product policy before implementation: support Google sign-in only, or support linking Google to existing password accounts.
- If linking is supported, use Firebase-supported linking flows only; never trust email string alone as proof of ownership.
- Handle `auth/account-exists-with-different-credential` explicitly with a safe, user-understandable flow (no account enumeration leaks).
- Keep `users/{uid}` keyed by Firebase UID; avoid creating second profile docs.
- Do not auto-overwrite existing profile fields/roles on Google sign-in.

## 7. Security considerations

### Confirmed strengths (verified)
- No Firebase Admin secrets in frontend; `.env.example` warns against service-account JSON/private keys.
- Firebase web config is env-driven (public by design) and not hardcoded in source.
- Admin access is custom-claim based, checked server-side in Firestore rules and in admin client by token claims.
- Admin area is separate provider/layout/routes and lazy-loaded.
- Public auth errors are intentionally generic for wrong credentials/user-not-found (`Incorrect email or password`).
- Password reset uses non-enumerating success path for `auth/user-not-found`.
- `safeNext()` prevents open redirects (only same-origin absolute path starting with `/`, rejects `//`).
- ProtectedRoute is UX-only; rules/comments acknowledge real protection is Firebase/Firestore rules.
- `ensureUserProfile` avoids overwriting existing profile fields except changed displayName.

### Risks / gaps relevant to Google sign-in (verified/derived)
- **Firestore rules block student profile writes:** `users/{uid}` `allow write: if isAdmin()` conflicts with code comments and prevents client profile create/update. Any Google sign-in profile bootstrap must not rely on currently blocked writes unless rules are carefully changed.
- **CSP may block/complicate Google OAuth:** `vercel.json` CSP currently allows Firebase identity/securetoken/firestore endpoints but does not include Google OAuth endpoints such as `https://accounts.google.com` (and possibly others depending on popup/redirect flow). Needs controlled validation before rollout.
- **Popup/redirect mobile behavior:** popup can be blocked on some mobile browsers; redirect flow requires correct authDomain/handler and return-state handling. No current implementation.
- **Account-linking conflict:** existing password account + Google same email can produce `auth/account-exists-with-different-credential`; no handler exists.
- **Email verification semantics differ:** Google accounts are often already verified (`emailVerified` may be true). UI should handle this (current Account page already reads `emailVerified`, so mostly compatible).
- **Profile overwrite risk:** future implementation must not replace existing displayName/email/role metadata blindly. Current `ensureUserProfile` is conservative for existing docs (good baseline).
- **No role fields in profile:** good (no privilege escalation via profile), but also means no place to accidentally preserve roles in profile; admin claim remains separate.
- **Sign-up persistence:** signup path does not set explicit persistence; Google sign-in path must choose/align persistence intentionally.
- **Local uncommitted sensitive-adjacent changes exist in workspace:** `src/styles/auth.css` etc. are unrelated but audit must not disturb them.

### Firestore rules observations (verified)
- `users/{uid}`: owner read only; admin-only write. No field validation for user docs.
- No student-create rule exists for self profile creation.
- Rules include other collections (analytics/events/channels/settings) with admin claim checks; Google sign-in should not require weakening these.
- Staging rules file also exists (`firestore.staging.rules`) - not inspected in detail; deployment target may differ (assumption/risk).

## 8. Recommended implementation plan (after approval)

1. **Confirm Firebase Console prerequisites (no code change):** enable Google provider, verify authorized domains (`localhost`, production domain, Vercel domains as needed), confirm email enumeration protection behavior and desired account-linking policy.
2. **Design account policy first:** decide whether same-email password users can link Google; document UX for `account-exists-with-different-credential`.
3. **Add minimal auth-service support:** in `src/lib/userAuth.js`, add Google sign-in function using Firebase Auth provider (prefer popup with redirect fallback only if tested; or explicit mobile-safe choice) and map errors safely. Reuse `safeNext`.
4. **Expose via AuthContext:** add `signInWithGoogle`/equivalent action without changing existing email/password APIs.
5. **UI changes (minimal):** add "Continue with Google" buttons on SignIn/SignUp (and optionally link flow entry) with accessible loading/error states; keep existing forms intact.
6. **Profile handling:** on successful Google sign-in, call `ensureUserProfile` using Firebase user data (displayName/email/photoURL if later needed). Do not overwrite existing role/admin-related data (none today) and do not create duplicate UID docs.
7. **Fix rules/profile strategy safely (critical):** reconcile `users/{uid}` rule mismatch. If profile docs are required, allow owner create/update only for a strict whitelist (displayName, email, createdAt/updatedAt) and deny role/admin fields; otherwise remove dead profile-write path. This requires explicit security review and deploy.
8. **CSP review:** validate whether `vercel.json` CSP needs Google auth domains for chosen flow; keep minimal allowlist.
9. **Test matrix:** new Google user, returning Google user, existing password user same email, popup blocked/mobile, sign-out, protected route redirect/next, admin login unaffected, Firestore rules deny privilege escalation.
10. **Only after live deploy/config verification:** confirm production sign-in.

## 9. Exact files likely to require modification (implementation phase)

### Code (likely)
- `src/lib/userAuth.js` - add Google provider sign-in, error mapping, optional link/redirect result handling.
- `src/context/AuthContext.jsx` - expose Google sign-in action in context.
- `src/pages/SignIn.jsx` - add Google sign-in button/action and error display.
- `src/pages/SignUp.jsx` - add Google sign-up/sign-in button/action and copy.
- `src/components/AuthForm.jsx` or `src/styles/auth.css` - shared Google button styling/layout (minimal; only if needed).
- `src/lib/userProfile.js` - only if profile field handling needs adjustment for Google users (e.g., missing name) while preserving non-overwrite behavior.
- `src/pages/Account.jsx` - only if provider-specific UX is needed (e.g., password-reset/verifications messaging for Google-only accounts). Avoid unnecessary changes.

### Config/rules (likely, requires careful approval)
- `firestore.rules` - if student profile create/update is intended to work; must remain least-privilege and admin-claim based.
- `firestore.staging.rules` - keep staging/prod parity if both used.
- `vercel.json` - CSP adjustments only if required by chosen Google auth flow.
- `.env.example` / docs (optional) - document Google provider setup; no secrets.

### Files that should NOT need auth-logic changes
- `src/lib/adminAuth.js`, `src/components/admin/*`, `src/pages/admin/*` (admin claim system remains separate).
- `src/components/ProtectedRoute.jsx` (already auth-state based).
- `src/App.jsx` routing (unless adding a dedicated callback route, which should be avoided unless redirect flow requires it).

## 10. Unresolved questions / configuration requirements

1. **Firebase Console:** Is Google provider enabled for the project used by this site? (unknown)
2. **Authorized domains:** are production + preview + localhost domains authorized for OAuth? (unknown)
3. **Account-linking policy:** when an existing email/password user uses Google with same email, should accounts be linked (safe flow) or blocked with guidance? (product decision)
4. **Email enumeration protection:** is Firebase Auth email enumeration protection enabled? This affects error behavior and safe UX. (unknown)
5. **Profile-write intent:** should students be able to create/update their own `users/{uid}` doc? Current rules block it; code expects best-effort self-write. (needs decision)
6. **Deployed rules parity:** are repo `firestore.rules` the rules actually deployed to production/staging? (unknown)
7. **Google sign-in flow choice:** popup, redirect, or popup-with-fallback? Mobile browser compatibility needs real-device validation.
8. **CSP for Google auth:** current `vercel.json` CSP may be insufficient for OAuth popup/redirect; exact required domains depend on chosen flow and Firebase behavior. Must be validated in browser network/CSP console after staging config.
9. **Password reset/account management for Google-only users:** should Account page hide/change password-reset messaging? (current UI has no password-change flow; low impact)
10. **Data retention/profile schema:** should we store provider IDs/photoURL/lastLoginAt? Current schema is minimal; adding fields affects rules and privacy copy.

## Audit conclusion
- **Google sign-in can be added safely** (architecturally) because public auth is centralized and admin auth/authorization is separately claim-based.
- **Main blockers/risks before implementation:** account-linking policy for same-email existing users, Firestore `users/{uid}` rule/code mismatch, CSP/OAuth-domain configuration, and mobile popup/redirect behavior.
- **No code/config/rules were changed during this audit.**
