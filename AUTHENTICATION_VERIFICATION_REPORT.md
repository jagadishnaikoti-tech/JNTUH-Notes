# AUTHENTICATION_VERIFICATION_REPORT.md

## Date
2026-12-15

## Build verification
- **Command:** `npm run build`
- **Result:** **PASS**
- Vite production build completed successfully.
- `gen-seo.mjs` wrote 67 route documents and sitemap.xml (66 URLs).
- `vercel.json` JSON parse check: **PASS**.

## Verification method (important)
- **Source-code / config verification:** completed in this workspace.
- **Live production verification (real Firebase + deployed Vercel headers):** **NOT executed** here (no live browser session against production, no Firebase credentials/console access, and no authorized test account was used).
- Statuses below distinguish **code/config verified** vs **live-test blocked**.

## Test results

| # | Test | Status | Evidence / notes |
|---|---|---|---|
| 1 | Create account with valid details | **BLOCKED (live test)** / Code path PASS | Code calls `createUserWithEmailAndPassword` (`src/lib/userAuth.js`) with validated name/email/password; on success navigates to `next` (`/account`). CSP fix now allows `identitytoolkit.googleapis.com` + `securetoken.googleapis.com` required for this request. Must be confirmed on deployed production with an approved test email. |
| 2 | Create account with an already registered email | **BLOCKED (live test)** / Code path PASS | Firebase error `auth/email-already-in-use` is mapped to: "An account already exists for that email. Try signing in instead." (userAuth.js). UI displays mapped message via `AuthMessage`. |
| 3 | Sign in with valid credentials | **BLOCKED (live test)** / Code path PASS | Code calls `setPersistence` then `signInWithEmailAndPassword` (`src/lib/userAuth.js`). On success navigates to `next`. CSP fix allows required auth endpoints. Must be confirmed on deployed production with an approved test account. |
| 4 | Sign in with an incorrect password | **BLOCKED (live test)** / Code path PASS | `auth/wrong-password` / `auth/invalid-credential` / `auth/invalid-login-credentials` mapped to non-enumerating "Incorrect email or password." |
| 5 | Sign in with an unregistered email | **BLOCKED (live test)** / Code path PASS | `auth/user-not-found` mapped to same non-enumerating "Incorrect email or password." (no account enumeration). |
| 6 | Password visibility toggle | **PASS (source-code)** | `AuthForm.jsx` `AuthInput` supports `reveal` prop; toggles `type` between `password`/`text`, uses Eye/EyeOff button, has `aria-label` and `aria-pressed`. Used by Sign In password, Sign Up password/confirm, and reveal is wired correctly. (No live browser click test run here.) |
| 7 | Password recovery flow | **BLOCKED (live test)** / Code path PASS | `ForgotPassword.jsx` validates email, calls `sendPasswordReset` -> `sendPasswordResetEmail` (userAuth.js). Unknown-email case is intentionally swallowed to avoid enumeration; known errors mapped. Success message is neutral. CSP fix allows identitytoolkit endpoint needed for reset. |
| 8 | Authentication persistence after page refresh | **PASS (source-code)** / Live confirm BLOCKED | Sign in sets persistence via `setPersistence` to `browserLocalPersistence` when "Keep me signed in" is checked (default true) or `browserSessionPersistence` when unchecked. `AuthContext` subscribes to `onAuthStateChanged` on mount, restoring session. `ProtectedRoute` shows loading state while auth resolves. |
| 9 | Sign-out behavior | **PASS (source-code)** / Live confirm BLOCKED | `Account.jsx` calls `signOut()` then navigates to `/`. `userAuth.signOutStudent()` calls Firebase `signOut(auth)`. `onAuthStateChanged` will update context to signed-out; `ProtectedRoute` redirects to sign-in for protected pages. |
| 10 | Firebase token/network requests are not blocked by CSP | **PASS (config) / Live confirm BLOCKED** | `vercel.json` connect-src now includes: `https://identitytoolkit.googleapis.com`, `https://securetoken.googleapis.com`, `https://firestore.googleapis.com`, `https://firebaseinstallations.googleapis.com`, `https://www.google-analytics.com`, `https://region1.google-analytics.com`, `https://www.googletagmanager.com`, and `'self'`. This removes the identified CSP block. Must be confirmed after deploy by checking browser console for no CSP violations and Network tab shows successful Firebase requests. |

## Additional checks performed
- Confirmed no UI/layout/styling files were changed.
- Confirmed no Firebase Auth architecture replacement.
- Confirmed no Firestore rules/schema changes.
- Confirmed no secrets/keys were printed or added.
- Confirmed `firebase.js` uses env vars and degrades gracefully when unconfigured.
- Confirmed student and admin auth both rely on the same Firebase Auth endpoints (admin will also benefit from the CSP fix).

## Remaining manual steps / blockers for full live verification
1. **Deploy to Vercel** (required for vercel.json CSP to take effect).
2. Confirm Firebase Console: Email/Password provider enabled.
3. Confirm Firebase Console: production domain is in Authorized domains.
4. Confirm Vercel Production env vars (`VITE_FIREBASE_*`) are set for the intended Firebase project.
5. Test with an existing approved test account (do not create random personal accounts without authorization):
   - Sign in with valid credentials.
   - Sign in with wrong password.
   - Sign in with unregistered email.
   - Sign out.
   - Refresh page while signed in (persistence).
   - Forgot password flow.
6. For Create Account live test, use an approved test email address only.
7. In DevTools after deploy: verify no CSP violation errors for identitytoolkit/securetoken/firestore requests.

## Final status
- **Root cause identified:** Yes (CSP `connect-src` missing Firebase endpoints).
- **Minimal fix applied:** Yes (`vercel.json` connect-src updated).
- **Build:** PASS.
- **Sign In / Create Account genuinely working in live production:** **BLOCKED pending deployment + live Firebase/console verification**. Source-code and CSP configuration now support the required Firebase requests. 

**Summary:** The code-level auth flow was correct; the production CSP blocked Firebase Auth network requests. The CSP fix is applied and builds cleanly, but live production confirmation is still required after redeploy with valid Firebase configuration.