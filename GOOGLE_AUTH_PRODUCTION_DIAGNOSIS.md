# GOOGLE_AUTH_PRODUCTION_DIAGNOSIS.md

## Date
2026-12-17

## Scope
Read-only investigation of the immediate Google Sign-In failure on Vercel Production for commit `f0464e34971e266730631513fe6be1d37820ed65`.

No files, Firebase settings, Vercel environment variables, Firestore rules, or authentication code were modified. No commit, push, or deployment was performed. No real Google credentials were entered.

## Summary

| Item | Finding |
|---|---|
| Root cause / most likely cause | Production CSP blocks `https://apis.google.com/js/api.js`, which Firebase Auth loads while initializing Google Sign-In. |
| Exact Firebase error code | `auth/internal-error` |
| Fail point | **During** `signInWithPopup()`, in Firebase Auth's Google provider bootstrap, before the Google account-selection window opens. |
| Visible message | `Something went wrong. Please try again.` |
| Why that message | `auth/internal-error` is mapped to the generic/default message; the Google-specific map has no override for it. |
| Firebase Auth initialized? | Yes. |
| Local vs production Firebase project | Same non-secret project ID and auth domain. |
| Configuration mismatch? | No project/auth-domain mismatch found. |

## Root cause

The production Content-Security-Policy header allows scripts only from:

```text
'self' https://www.googletagmanager.com
```

Firebase Auth's Google provider injects this script during `signInWithPopup()`:

```text
https://apis.google.com/js/api.js?onload=__iframefcb...
```

Production blocks it:

```text
Loading the script 'https://apis.google.com/js/api.js?onload=__iframefcb697991'
violates the following Content Security Policy directive:
"script-src 'self' https://www.googletagmanager.com".
... The action has been blocked.
```

Firebase Auth handles the script `onerror` by creating an `auth/internal-error`. The production bundle confirms this logic:

```js
i.onerror = (r) => {
  const s = T("internal-error");
  s.customData = r;
  t(s);
};
```

with:

```js
gapiScript: "https://apis.google.com/js/api.js"
```

So the click reaches `signInWithPopup()`, but the SDK fails while loading the Google API script. The Google account-selection popup never opens.

## Exact error code and operation

Reproduced read-only in the production browser against the loaded Firebase Auth SDK:

```json
{
  "ok": false,
  "code": "auth/internal-error",
  "name": "FirebaseError",
  "message": "Firebase: Error (auth/internal-error)."
}
```

Stack excerpt:

```text
FirebaseError: Firebase: Error (auth/internal-error).
    at .../assets/index.esm-DJsEqZJj.js:61:778
    at .../assets/index.esm-DJsEqZJj.js:61:66
    at i.onerror (.../assets/index.esm-DJsEqZJj.js:1651:1023)
```

Operation: `signInWithPopup(auth, provider)` with `GoogleAuthProvider`.

Internal operation: Firebase Auth `loadJS("https://apis.google.com/js/api.js")`.

The UI catch in `src/pages/SignIn.jsx` calls `authErrorMessage(err, "google")`. In `src/lib/userAuth.js`, `AUTH_ERROR_MESSAGES["auth/internal-error"]` is:

```text
Something went wrong. Please try again.
```

That is exactly the reported production text.

## Click-handler trace

1. `SignIn.jsx` — `onGoogleSignIn()`:
   - guards duplicate submits,
   - clears the previous error,
   - sets `googleSubmitting`,
   - calls `signInWithGoogle({ next })`.

2. `userAuth.js` — `signInWithGoogle()`:
   - `getAuthInstance()` resolves the Firebase app and auth module,
   - `googleProvider()` constructs `new GoogleAuthProvider()` and sets `prompt: "select_account"`,
   - calls `signInWithPopup(auth, provider)`.

3. Firebase Auth production SDK:
   - tries to load `https://apis.google.com/js/api.js`,
   - CSP blocks the script,
   - `script.onerror` throws `auth/internal-error`,
   - the app catch maps it to the generic message.

### Errors checked before `signInWithPopup()`

| Possible pre-popup error | Expected code / UI text | Present here? |
|---|---|---|
| Firebase not configured | `auth/unconfigured` → `Sign-in is not available right now...` | No |
| Firebase app import failure | caught in `getFirebaseApp()` → `auth/unconfigured` | No |
| Firebase Auth chunk import failure | raw error, likely generic text | No — auth chunk loaded successfully |
| `getAuth(app)` failure | Firebase/raw error | No |
| `GoogleAuthProvider` construction failure | raw error, likely generic text | No |
| CSP block of GAPI script inside `signInWithPopup()` | `auth/internal-error` → generic text | **Yes** |

Conclusion: the failure is **during** `signInWithPopup()`, not before the call and not during app bootstrap.

## Firebase initialization in production

Evidence Firebase Auth/app initialization is working:

- `https://jntuh-notes.vercel.app/signin` renders the Google button. That page only renders the Google button when `isAuthAvailable()`/`isFirebaseConfigured` is true and the auth observer has resolved past `loading`.
- Production network log shows successful Firebase requests:
  - `https://firebase.googleapis.com/v1alpha/projects/-/apps/.../webConfig` — HTTP `200`
  - `https://firestore.googleapis.com/.../Listen/channel` — HTTP `200`
  - `https://firestore.googleapis.com/.../Write/channel` — HTTP `200`
- The Firebase Auth SDK chunk loaded successfully from the same origin.
- The failed request was specifically `apis.google.com/js/api.js`, not a Firebase config or SDK chunk.

## Non-secret production vs local configuration

Only non-secret identifiers are shown. No API keys, app IDs, tokens, or credentials are included.

| Setting | Local | Production |
|---|---|---|
| Firebase project ID | `jntuh-notes-6ef74` | `jntuh-notes-6ef74` |
| Firebase auth domain | `jntuh-notes-6ef74.firebaseapp.com` | `jntuh-notes-6ef74.firebaseapp.com` |
| API key present | Yes (value not shown) | Yes (value not shown) |
| App ID present | Yes (value not shown) | Yes (value not shown) |

The production bundle was inspected for the non-secret identifiers above. The local values came from `.env.local` without printing secret values.

## CSP and browser restrictions

The production response header matches `vercel.json`:

```text
default-src 'self';
script-src 'self' https://www.googletagmanager.com;
...
connect-src 'self' ... https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com;
frame-src https://drive.google.com;
...
```

Observed browser restrictions:

1. **Blocking the immediate failure**
   - `script-src` does not include `https://apis.google.com`.
   - Firebase Google provider requires that script.
   - Result: `auth/internal-error`.

2. **Likely next-stage restriction**
   - `frame-src` allows only `https://drive.google.com`.
   - Firebase Auth also uses an iframe at `https://<authDomain>/__/auth/iframe`.
   - A read-only iframe test to `https://jntuh-notes-6ef74.firebaseapp.com/` produced:
     ```text
     Framing 'https://jntuh-notes-6ef74.firebaseapp.com/' violates the following
     Content Security Policy directive: "frame-src https://drive.google.com".
     The request has been blocked.
     ```
   - This did not cause the immediate error, but may block the flow after the GAPI script is allowed.

3. A separate invalid header value was observed:
   ```text
   Failed to set referrer policy: The value 'strict-origin-when-no-referrer' is not one of ...
   ```
   This is unrelated to Google Sign-In.

## Why localhost works

Local development does not serve the Vercel `vercel.json` headers/CSP, so `https://apis.google.com/js/api.js` is allowed to load. The Firebase project and auth domain are the same locally and in production, so the difference is the production CSP, not credentials, project ID, or auth domain.

## Rules out

- **Google provider disabled:** would normally be `auth/operation-not-allowed`, shown as `Google sign-in is not available for this site right now.`
- **Unauthorized production domain:** would normally be `auth/unauthorized-domain`, shown as `Google sign-in is not available on this site address right now.`
- **Wrong Firebase project:** project ID and auth domain match local.
- **Firebase uninitialized:** Google button would not render / observer would report unconfigured.
- **Popup blocker:** `auth/popup-blocked` has a specific message and was not the observed code.

## Recommended minimal fix

Do **not** change auth code first. Update the production CSP in `vercel.json`:

1. Add the Google API script source:

   ```diff
   - script-src 'self' https://www.googletagmanager.com;
   + script-src 'self' https://www.googletagmanager.com https://apis.google.com;
   ```

2. Add the exact Firebase auth domain to `frame-src` to unblock the Firebase Auth iframe required later in the popup flow:

   ```diff
   - frame-src https://drive.google.com;
   + frame-src https://drive.google.com https://jntuh-notes-6ef74.firebaseapp.com;
   ```

Then redeploy so Vercel applies the new header. After that, re-test Google Sign-In on production and inspect the browser console before making any further changes.

If a later console error shows a blocked request to `https://www.googleapis.com`, add that origin to `connect-src` at that time; it was not the cause of the immediate failure observed here.

## Confirmation

- No source files, Firebase settings, Vercel environment variables, or Firestore rules were changed.
- No Vercel deployment was triggered.
- No commit or push was performed.
- No real credentials were used or recorded.
