# GOOGLE_AUTH_PHASE_14_DEPLOYMENT_REPORT.md

## Date
2026-12-17

## Scope
Read-only verification of the Vercel deployment triggered by the GitHub push of the CSP fix commit. No new deployment was triggered. No files, settings, environment variables, Firebase configuration, Firestore rules, or source code were modified. No commit or push was performed.

## Commit verified

- **Commit:** `916a2273797ffd4023ff5c4f7bb3760ca9a0437f`
- **Message:** `Fix CSP for Firebase Google Sign-In`
- **Repository:** `jagadishnaikoti-tech/JNTUH-Notes`

## Vercel deployment found

A Vercel deployment was found for the exact commit SHA.

| Item | Value |
|---|---|
| Creator | `vercel[bot]` |
| GitHub deployment ID | `8631561029` |
| Vercel deployment ID | `2xghD6Lo3ovC3XFQLPeUcBBQaCsq` |
| Vercel dashboard URL | `https://vercel.com/jagadish4/jntuh-notes/2xghD6Lo3ovC3XFQLPeUcBBQaCsq` |
| Deployment-specific URL | `https://jntuh-notes-9xu57a0bx-jagadish4.vercel.app` |
| Production site URL | `https://jntuh-notes.vercel.app` |
| Environment | Production |
| State | Ready / `success` |
| Description | `Deployment has completed` |
| Deployed SHA | `916a2273797ffd4023ff5c4f7bb3760ca9a0437f` |

### Deployment timeline
- `2026-12-17T12:15:55Z` — commit status `pending`: `Vercel is deploying your app`
- `2026-12-17T12:16:06Z` — commit status `success`: `Deployment has completed`
- `2026-12-17T12:16:07Z` — GitHub Deployment created, environment `Production`

### Production confirmation
GitHub Deployments API reported:
- `original_environment`: `Production`
- `environment`: `Production`
- `transient_environment`: `false`
- `ref`: `916a2273797ffd4023ff5c4f7bb3760ca9a0437f`
- `sha`: `916a2273797ffd4023ff5c4f7bb3760ca9a0437f`

Note: as in the earlier deployment review, GitHub's `production_environment` metadata field was `false` while both environment name fields were `Production`. This is GitHub metadata semantics and did not prevent the production deployment from completing.

## Deployment status

**Ready.**

The combined commit status is `success`, and the deployment status is `success` with `Deployment has completed`. It is not still building and did not fail.

## Deployed commit verification

The GitHub Deployment object for deployment `8631561029` explicitly contains:

```text
sha: 916a2273797ffd4023ff5c4f7bb3760ca9a0437f
ref: 916a2273797ffd4023ff5c4f7bb3760ca9a0437f
```

The Vercel commit status was created against the same exact SHA.

## Production URL check

Production site checked:

```text
https://jntuh-notes.vercel.app/signin
```

The live production response was read-only and returned the updated Content-Security-Policy header written in commit `916a227`.

## Live Content-Security-Policy

Live production header value:

```text
default-src 'self'; script-src 'self' https://www.googletagmanager.com https://apis.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com; connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://firebase.googleapis.com; frame-src https://drive.google.com https://jntuh-notes-6ef74.firebaseapp.com; base-uri 'self'; form-action 'self'
```

### Required CSP confirmations

| Requirement | Present live? | Evidence |
|---|---|---|
| `script-src` includes `https://apis.google.com` | **Yes** | `script-src 'self' https://www.googletagmanager.com https://apis.google.com` |
| `frame-src` includes `https://jntuh-notes-6ef74.firebaseapp.com` | **Yes** | `frame-src https://drive.google.com https://jntuh-notes-6ef74.firebaseapp.com` |

Both CSP fixes from commit `916a227` are live on the production domain.

## Errors

- **Deployment errors:** None reported by GitHub/Vercel statuses.
- **Build/deployment state:** Terminal `success`, not building.
- **Live CSP errors:** None found in the response header. Both previously blocked origins are present in the expected directives.
- **Note:** A separate, unrelated invalid `Referrer-Policy` value (`strict-origin-when-no-referrer`) was observed in earlier diagnosis. It is not a CSP issue and is outside this report's scope.

## Confirmation
- No new deployment was triggered.
- No files or settings were modified.
- No commit or push was performed.
- No Vercel project settings or environment variables were changed.
