# AUTHENTICATION_ROOT_CAUSE_REPORT.md

## Date
2026-12-15

## Reported symptom
- **Sign In** and **Create Account** both fail on the deployed site.
- UI error shown to the user: **"Network error. Check your connection and try again."**
- Screenshot context (from user): Create Account failure showing the same network error message.

## Scope of investigation
I inspected the complete student auth flow (Sign In, Create Account, Forgot Password, Account page, AuthContext, ProtectedRoute), the Firebase bootstrap/config, the admin auth flow for comparison, environment variable naming, and the Vercel deployment security headers (CSP).

## Evidence (source-code)

### 1) The error message maps to Firebase `auth/network-request-failed`
- `src/lib/userAuth.js` maps `auth/network-request-failed` to: `"Network error. Check your connection and try again."` (line 71-72).
- Both Sign In (`src/pages/SignIn.jsx`) and Create Account (`src/pages/SignUp.jsx`) catch errors and display `authErrorMessage(err)`.
- This confirms the Firebase Auth SDK is throwing `auth/network-request-failed` (or an error with that code) for both flows.

### 2) Auth code paths are structurally correct
- `src/lib/userAuth.js` uses the correct Firebase modular SDK methods:
  - Sign up: `createUserWithEmailAndPassword` (line 122-126), then `updateProfile`, then `sendEmailVerification` (best-effort), then `ensureUserProfile` (best-effort).
  - Sign in: `setPersistence` (local/session based on "Keep me signed in") then `signInWithEmailAndPassword` (lines 171-179).
  - Password reset: `sendPasswordResetEmail` (line 204).
- `src/context/AuthContext.jsx` subscribes to auth state via `observeStudentAuth` (`onAuthStateChanged`) and exposes session/profile state to the app.
- `src/components/ProtectedRoute.jsx` guards `/account` and preserves `?next=` redirect.
- `src/pages/ForgotPassword.jsx` uses the same auth service and shows a non-enumerating confirmation.
- `src/pages/Account.jsx` supports name update, verification resend, verification refresh (`reload`), and sign out.

No incorrect import, missing await, or obvious logic defect was found in the auth flow that would produce `auth/network-request-failed` on its own.

### 3) Firebase initialization is configured by env vars (names confirmed)
- `src/lib/firebase.js` reads: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`.
- `.env.example` documents the same required names.
- The code treats config as present when `apiKey && projectId && appId` are truthy.
- I did **not** read/print `.env.local` or any secret values.

### 4) Critical CSP mismatch in `vercel.json` (root cause)
`vercel.json` defined this Content-Security-Policy:

`default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src https://www.googletagmanager.com; frame-src https://drive.google.com; base-uri 'self'; form-action 'self'`

The `connect-src` directive allowed only `https://www.googletagmanager.com`.

**Missing required endpoints (actually used by the app):**
- `https://identitytoolkit.googleapis.com` — Firebase Auth (sign up, sign in, password reset, email verification, account lookup/update). **Required for the reported bug.**
- `https://securetoken.googleapis.com` — Firebase Auth token exchange/refresh. **Required for auth session stability.**
- `https://firestore.googleapis.com` — Firestore (used by `users/{uid}` profile read/write, analytics event writes, channel reads, alerts/ingest paths).
- `https://firebaseinstallations.googleapis.com` — Firebase Installations (used by Firebase Analytics SDK).
- `https://www.google-analytics.com` and `https://region1.google-analytics.com` — GA4 measurement endpoints used by gtag/analytics.

Because `connect-src` is explicitly set, browser requests to endpoints not listed are blocked by CSP. Firebase Auth web SDK requests to `identitytoolkit.googleapis.com` / `securetoken.googleapis.com` are therefore blocked in the browser, and the SDK surfaces this as `auth/network-request-failed`. This matches the exact symptom.

### 5) Why this presents as "Network error"
A CSP-blocked fetch/XHR fails at the browser network layer before reaching Firebase. The Firebase Auth SDK reports this as `auth/network-request-failed`, which the app correctly maps to the user-facing network message. The message is not misleading for the SDK error code; the underlying cause is CSP blocking.

## Root cause (conclusion)
**Primary root cause:** Production Content Security Policy in `vercel.json` did not allow Firebase Auth endpoints in `connect-src` (`https://identitytoolkit.googleapis.com`, `https://securetoken.googleapis.com`). The browser blocked Firebase Auth requests, causing Firebase to throw `auth/network-request-failed` for both Create Account and Sign In.

**Secondary related issue (same CSP):** Firestore/Firebase Installations/GA endpoints were also not allowed in `connect-src`, which would also break profile/analytics/channel Firestore calls in production.

## What was NOT identified as the root cause
- Incorrect Firebase Auth method usage (code uses correct methods).
- Broken form submission handlers (handlers call the auth service correctly).
- Missing error mapping for the observed Firebase code (it is mapped).
- UI/form component issue.

## Remaining possible non-code blockers (must be verified in Firebase Console / deployment)
These are not proven by source code but can still cause auth failures in production and should be checked:
1. **Firebase Authentication Email/Password provider enabled** in Firebase Console (Authentication → Sign-in method).
2. **Authorized domains** include the production Vercel domain (Authentication → Settings → Authorized domains).
3. **Vercel env vars** (`VITE_FIREBASE_*`) are set for the production deployment and match the intended Firebase project.
4. The deployed production response actually includes the updated CSP after redeploy (Vercel header config applies on deploy).

## Files inspected
- `src/pages/SignIn.jsx`
- `src/pages/SignUp.jsx`
- `src/pages/ForgotPassword.jsx`
- `src/pages/Account.jsx`
- `src/components/AuthForm.jsx`
- `src/components/ProtectedRoute.jsx`
- `src/context/AuthContext.jsx`
- `src/lib/userAuth.js`
- `src/lib/userProfile.js`
- `src/lib/firebase.js`
- `src/lib/adminAuth.js`
- `src/lib/analytics.js`
- `vercel.json`
- `.env.example`
- `src/App.jsx` (route wiring context)
- `src/main.jsx` (bootstrapping context)