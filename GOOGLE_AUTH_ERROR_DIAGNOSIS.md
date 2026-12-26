# GOOGLE_AUTH_ERROR_DIAGNOSIS.md

## Date
2026-12-17

## Scope
READ-ONLY diagnosis. No code, Firebase settings, Firestore rules, environment files, commits, pushes, or deploys performed.

## Files inspected
- `src/lib/firebase.js`
- `src/lib/userAuth.js`
- `src/context/AuthContext.jsx`
- `src/pages/SignIn.jsx`
- `src/pages/SignUp.jsx`
- `.env.local` (only project ID / auth domain values inspected; secrets not printed)

## Firebase project used locally (safe to display)
- **Project ID:** `jntuh-notes-6ef74`
- **Auth domain:** `jntuh-notes-6ef74.firebaseapp.com`
- Source: `.env.local` (`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`) consumed by `src/lib/firebase.js`.

No API keys, passwords, tokens, or service-account credentials are included in this report.

## Actual Firebase error code
- **Code:** `auth/operation-not-allowed`
- **Evidence:** clicking "Continue with Google" on `http://localhost:4187/signin` produced exactly this UI message: "Email and password sign-in is not enabled for this site." This exact string is mapped only to `AUTH_ERRORS["auth/operation-not-allowed"]` in `src/lib/userAuth.js` and is passed through via `authErrorMessage(err)` used by SignIn/SignUp.

## Root cause (identified)
- Firebase returned `auth/operation-not-allowed` during Google sign-in in the local project (`jntuh-notes-6ef74`).
- This Firebase error for Google popup sign-in means the **Google sign-in provider is not enabled for that Firebase project** (or the operation is not allowed for that provider/project configuration). The email/password provider status is not implicated by the sign-in action itself; the app's generic error mapping made it look like an email/password issue.
- `src/lib/userAuth.js` initializes the Google provider correctly (`new GoogleAuthProvider()` via `signInWithGoogle()`), so this is not a provider-initialization bug in code.

## Incorrect error mappings
- **Yes.** `AUTH_ERRORS["auth/operation-not-allowed"]` is globally mapped to: "Email and password sign-in is not enabled for this site."
- That message is correct for email/password sign-in/sign-up, but misleading when the same Firebase code is returned by Google sign-in. Firebase reuses `auth/operation-not-allowed` across provider operations; the app does not distinguish the operation context.

## Local authorized-domain check
- Tested on `http://localhost:4187/signin`: Google sign-in reached Firebase Auth and returned `auth/operation-not-allowed` (no unauthorized-domain warning).
- Tested on `http://127.0.0.1:4187/signin`: Firebase console warning appeared: "The current domain is not authorized for OAuth operations. Add your domain (127.0.0.1) to the OAuth redirect domains list..." and UI showed "Google sign-in is not available on this site address right now." This maps to `auth/unauthorized-domain`.
- Conclusion: `localhost` is configured/allowed for OAuth in the local Firebase project; `127.0.0.1` is not. Use `http://localhost:<port>` for local Google sign-in tests unless 127.0.0.1 is explicitly added to Firebase Authorized Domains.

## Environment/project alignment
- Local app is using Firebase project `jntuh-notes-6ef74` (from `.env.local`).
- User stated Google provider is enabled for production domain `jntuh-notes.vercel.app`; that does not guarantee it is enabled in the local project if a different local project/env is used. This must be verified in Firebase Console for `jntuh-notes-6ef74` if it differs from the production project.

## Recommended fix (not applied)
1. Verify in Firebase Console (Authentication → Sign-in method) that **Google** is enabled for project `jntuh-notes-6ef74` (the project used by `.env.local`). If the intended local project is different, point local env vars to that project instead.
2. Keep `localhost` authorized; add `127.0.0.1` only if local tests should use it.
3. Code fix (separate approval): make Google-specific error mapping contextual so `auth/operation-not-allowed` during Google sign-in shows a Google-appropriate message, e.g. "Google sign-in is not enabled for this Firebase project. Enable the Google provider in Firebase Authentication." Keep the existing email/password message for email/password operations.
