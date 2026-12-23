# GOOGLE_AUTH_PHASE_12_CSP_FIX_REPORT.md

## Date
2026-12-17

## Scope
Minimal production CSP fix for the Google Sign-In failure diagnosed in `GOOGLE_AUTH_PRODUCTION_DIAGNOSIS.md`.

Strict scope followed:
- Modified **only** `vercel.json`.
- Did **not** modify authentication source code.
- Did **not** modify Firebase configuration.
- Did **not** modify Firestore rules.
- Did **not** weaken unrelated security policies.
- Did **not** commit, push, or deploy.

## Previous CSP directives
Full previous `Content-Security-Policy` value:

```text
default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com; connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com; frame-src https://drive.google.com; base-uri 'self'; form-action 'self'
```

Directive breakdown:

| Directive | Previous value |
|---|---|
| `default-src` | `'self'` |
| `script-src` | `'self' https://www.googletagmanager.com` |
| `style-src` | `'self' 'unsafe-inline' https://fonts.googleapis.com` |
| `font-src` | `'self' https://fonts.gstatic.com` |
| `img-src` | `'self' data: https://www.googletagmanager.com https://www.google-analytics.com` |
| `connect-src` | `'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com` |
| `frame-src` | `https://drive.google.com` |
| `base-uri` | `'self'` |
| `form-action` | `'self'` |

## Updated CSP directives
Full updated `Content-Security-Policy` value:

```text
default-src 'self'; script-src 'self' https://www.googletagmanager.com https://apis.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com; connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com; frame-src https://drive.google.com https://jntuh-notes-6ef74.firebaseapp.com; base-uri 'self'; form-action 'self'
```

Directive breakdown:

| Directive | Updated value |
|---|---|
| `default-src` | `'self'` (unchanged) |
| `script-src` | `'self' https://www.googletagmanager.com https://apis.google.com` |
| `style-src` | `'self' 'unsafe-inline' https://fonts.googleapis.com` (unchanged) |
| `font-src` | `'self' https://fonts.gstatic.com` (unchanged) |
| `img-src` | `'self' data: https://www.googletagmanager.com https://www.google-analytics.com` (unchanged) |
| `connect-src` | `'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com` (unchanged) |
| `frame-src` | `https://drive.google.com https://jntuh-notes-6ef74.firebaseapp.com` |
| `base-uri` | `'self'` (unchanged) |
| `form-action` | `'self'` (unchanged) |

## Exact changes

Only two origins were added to the existing CSP value:

1. **`script-src`**: added `https://apis.google.com`
   - Required for Firebase Auth Google Sign-In to load the Google API script (`https://apis.google.com/js/api.js`) during `signInWithPopup()`.

2. **`frame-src`**: added `https://jntuh-notes-6ef74.firebaseapp.com`
   - Required for Firebase Auth's popup/iframe helper hosted on the configured Firebase auth domain (`__/auth/iframe` / handler flow).

No directives were removed. No directives were duplicated. No unrelated origins were added. No `unsafe-inline` or `unsafe-eval` was added to `script-src`.

## Presence check
- `https://apis.google.com` was **not present** in `script-src` before the change; added.
- `https://jntuh-notes-6ef74.firebaseapp.com` was **not present** in `frame-src` before the change; added.

## Security impact
- **Minimal, targeted relaxation.** The change allows scripts only from Google's API host (`https://apis.google.com`) and framing only from the project's exact Firebase auth domain (`https://jntuh-notes-6ef74.firebaseapp.com`).
- **No broad wildcard added.** No `*.google.com`, no `*`, and no Firebase wildcard frame origin was added.
- **No script execution policy weakened beyond the needed origin.** `script-src` still does not include `'unsafe-inline'` or `'unsafe-eval'`.
- **Existing protections preserved.** `default-src 'self'`, `base-uri 'self'`, `form-action 'self'`, and all existing allowlisted origins remain unchanged.
- **Residual note:** `frame-src` now allows the exact Firebase auth domain used by this deployment; if the Firebase auth domain changes in a future deployment, CSP must be reviewed alongside that config change.

## Build result
Command: `npm run build`

Result: **PASS**

- `vite v5.4.21 building for production...`
- `✓ 1673 modules transformed.`
- `✓ built in 21.39s`
- `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

## Git checks
Commands run:
- `git diff --check`
- `git diff -- vercel.json`

`git diff --check` output:
- `warning: in the working copy of 'vercel.json', LF will be replaced by CRLF the next time Git touches it` (line-ending warning only; no whitespace/error markers)

`git diff -- vercel.json` confirms only the intended CSP value line changed (one deletion, one addition).

## Git status
`git status --short`:

```text
 M vercel.json
?? GOOGLE_AUTH_ERROR_DIAGNOSIS.md
?? GOOGLE_AUTH_FINAL_REVIEW.md
?? GOOGLE_AUTH_PHASE_10_DEPLOYMENT_STATUS.md
?? GOOGLE_AUTH_PHASE_1_AUDIT.md
?? GOOGLE_AUTH_PHASE_3_1_REVIEW.md
?? GOOGLE_AUTH_PHASE_3_REPORT.md
?? GOOGLE_AUTH_PHASE_4_TEST_REPORT.md
?? GOOGLE_AUTH_PHASE_7_REPORT.md
?? GOOGLE_AUTH_PHASE_8_FINAL_GIT_REVIEW.md
?? GOOGLE_AUTH_PRODUCTION_DIAGNOSIS.md
?? MOBILE_HEADER_FIX_REPORT.md
?? MOBILE_HERO_IMAGE_SEARCH_FIX_REPORT.md
?? MOBILE_OVERFLOW_FIX_REPORT.md
?? MOBILE_VERTICAL_GAP_FIX_REPORT.md
?? MOBILE_VERTICAL_GAP_INVESTIGATION.md
?? RESPONSIVE_REMAINING_BUGS.md
?? RESPONSIVE_UI_AUDIT_REPORT.md
?? RESPONSIVE_UI_FIX_REPORT.md
?? RESPONSIVE_UI_TEST_REPORT.md
?? RESPONSIVE_VISUAL_QA_REPORT.md
```

Confirmation:
- **Only `vercel.json` was modified** (tracked change).
- The report files listed as `??` are untracked files already present/requested in this workspace; none were modified as part of this fix except this report file was created as requested.
- No other source/config files were changed.

## Confirmation
- No commit was created.
- No push was performed.
- No deployment was triggered.
- No Firebase settings, Vercel environment variables, Firestore rules, or authentication code were changed.
