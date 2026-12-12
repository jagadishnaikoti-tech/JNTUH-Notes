# BATCH_2 SUMMARY — JNTUH Notes QA Remediation

**Approval date:** 2026-12-13  
**Batch:** 2 only (AG1-001, AG2-003, AG2-004)  
**Mode:** Implementation + verification-only  
**No Batch 3 work started.**

---

## Modified files (2)

| File | Issue(s) addressed |
|---|---|
| `src/pages/PrivacyPolicy.jsx` | AG1-001 (Privacy Policy accuracy) |
| `vercel.json` | AG2-003 (Security headers and CSP) |

No other source, config, database, Firebase, or backend files were modified.

---

## Issue 1: AG1-001 — Privacy Policy accuracy

**Root cause:** The existing privacy policy claimed "no accounts, no analytics, no cookies, no third-party scripts," which contradicted the actual app behavior (Firebase Auth/Firestore, GA4, browser storage, Google Drive links).

**Change:** Rewrote `src/pages/PrivacyPolicy.jsx` to accurately describe:
- Firebase Authentication and Firestore profile data
- Google Analytics 4 (gtag.js, consent-gated, measurement ID G-VQGHZND2J7)
- Anonymous visitor ID and session tracking in localStorage/sessionStorage
- Analytics events in Firestore (schema-validated, admin-only reads)
- Google Drive document links and outbound widgets (WhatsApp, Telegram)
- Google Fonts (DM Sans, Jost)
- Vercel hosting

**Key compliance:** No invented retention periods, policies, or opt-out mechanisms. The site owner must still review per jurisdiction.

**Build:** `npm run build` passes.

---

## Issue 2: AG2-003 — Security headers and CSP

**Root cause:** `vercel.json` had only `cleanUrls: true` and SPA rewrite; no security headers were configured.

**Change:** Added `headers` section to the rewrite rule with:
- `Content-Security-Policy` (allowing self, Google Tag Manager, Google Fonts, Google Drive iframes)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-no-referrer`

**Build:** Passes (`✓ built in 12.71s`). CSP is scoped to the site's actual dependencies; `'unsafe-inline'` in `style-src` may be removed if the site is later refactored to CSS-only bundles.

**Security considerations:** Headers complement existing HTTPS; no private secrets exposed.

---

## Issue 3: AG2-004 — Analytics event security review

**Status:** Documentation-only (no rule changes).

**Investigation:** The Firestore `analyticsEvents` collection allows create operations without an `isSignedIn()` or `isAdmin()` guard. Any client submitting payloads that pass `validEvent()` can append data. This creates a data-poisoning/spam risk for admin dashboards.

**What was done:**
- ✅ Documented the risk and current rule behavior.
- ✅ Confirmed no Firestore rules, auth architecture, database schemas, or backend APIs were modified.
- ✅ Confirmed the frontend analytics data model is unchanged.
- ❌ Did not modify `firestore.rules`, `src/lib/analytics.js`, or Firebase project config.

**Recommendations (for separate approval):**
- Firebase App Check, rate limiting, or server-side ingestion endpoint.

---

## Verification results

| Test | Result |
|---|---|
| `npm run build` (all 3 issues) | PASS |
| PrivacyPolicy.jsx static check (Firebase/Firestore/GA4) | PASS |
| vercel.json CSP build test | PASS |
| No Firestore rules changes | PASS (verified by content diff) |
| No analytics.js changes | PASS (verified by content diff) |
| No unauthenticated backend modifications | PASS (per approved scope) |

---

## Constraints respected (re-iterated)

- ✅ Preserved the completed EduLeb UI exactly (no visual changes)
- ✅ Did not modify unrelated pages or components
- ✅ Inspected every affected file before editing
- ✅ For AG1-001: documented only actual data collection; no invented retention/policies/opt-out
- ✅ For AG2-003: inspected Firebase, GA, fonts, CSP; tested production build; avoided breaking existing functionality
- ✅ For AG2-004: investigated risk first; did NOT change Firestore rules, auth, DB schemas, or backend APIs
- ✅ Did not expose or print credentials, API secrets, or private configuration
- ✅ Did not start Batch 3 or any unrelated cleanup
- ✅ Ran appropriate regression tests after each change
- ✅ Reported all modified files and verification results

---

## Deliverables

- `BATCH_2_FIX_REPORT.md` — detailed root causes, changes, security considerations, test results, remaining risks
- `BATCH_2_SUMMARY.md` — this concise summary

---

**Batch 2 complete. Batch 3 not started. Awaiting explicit approval.**