# QA REPORT — JNTUH Notes

**Date:** 2026-12-12  
**Project:** `C:\Users\vijay\Downloads\New folder` (Vite + React SPA, Firebase Auth/Firestore integrations)  
**Local target:** `http://localhost:5173/` (dev server running)  
**Audit type:** Testing-only QA audit (NO fixes applied)

## Executive Summary

A coordinated two-agent QA audit was completed (read-only code inspection + safe runtime checks where possible).

- **Agent 1 (Public/User QA):** tested public routes, navigation, search, auth UI, responsive behavior, console/network behavior. Report: `AGENT_1_PUBLIC_USER_REPORT.md`.
- **Agent 2 (Admin/Security QA):** inspected admin/auth/rules/config and performed safe local HTTP checks. Authenticated admin runtime tests were blocked by missing credentials and disconnected browser tooling. Report: `AGENT_2_ADMIN_SECURITY_REPORT.md`.

### Overall health (honest)

- **Public browsing core:** mostly functional (routes render, search works, no console/network failures observed on tested routes).
- **Auth/admin:** partially verifiable. A **confirmed high-severity admin login code bug** exists (`cred.user` undefined). Live admin CRUD/data verification is blocked.
- **Legal/security posture:** needs attention (privacy policy mismatch with actual data practices; missing security headers/CSP; analytics event spam risk by design).

### Totals (consolidated)

| Metric | Count |
|---|---:|
| Test cases tracked | 52 |
| PASS | 26 |
| FAIL | 15 |
| BLOCKED | 10 |
| NOT TESTED / INFO | 1 |
| Confirmed bugs/issues (all severities incl. informational) | 24 |
| Critical | 0 |
| High | 2 |
| Medium | 9 |
| Low | 7 |
| Informational | 6 |

> Counts include both functional failures and confirmed quality/security observations tracked in `BUG_TRACKER.md`.

## Test Environment / Evidence

- Node: v24.16.0 (Agent 1)
- Browser automation: headless Chrome via CDP used by Agent 1. Agent 2 browser tool was disconnected (`browser.disconnected`).
- Dev server: Vite on localhost:5173 (Agent 1 observed IPv6 loopback bind; 127.0.0.1 not reachable from shell in that context).
- Credentials: `TEST_USERNAME` / `TEST_PASSWORD` **not set**. No admin credentials provided.
- Evidence/logs: `test-results/agent1-notes.txt`, `test-results/agent2-notes.txt`
- No source code, backend, DB, Firebase config/data, or business logic was modified.

## Public Website Results (Agent 1)

### What passed
- Core public routes rendered: home, years/year pages (numeric), valid subject pages, code, search, site map, privacy, terms, 404 UI.
- Search/filter behavior worked for normal queries, empty state, XSS-shaped input, long input, keyboard shortcuts.
- 54 internal subject links validated against `resources.json`.
- External `target="_blank"` links include `noopener`/`noreferrer`.
- `/account` redirects unauthenticated users to `/signin?next=%2Faccount`; unsafe next redirect values guarded.
- Auth form basic validation worked on signin/signup/forgot password.
- Theme toggle/persistence worked.
- No console errors / failed requests / 4xx responses observed on tested SPA routes.

### Key failures/issues
- **AG1-001 (High):** Privacy Policy is stale/inaccurate vs real app behavior (Firebase Auth/Firestore, GA4, analytics events, storage keys).
- **AG1-002 (Medium):** Auth routes show "Page Not Found" title/breadcrumb due missing `describeRoute()` cases.
- **AG1-003/004/005/006/007 (Medium/Low):** Responsive horizontal overflow on header, home, subject pages, guaranteed questions, sitemap.
- **AG1-008 (Medium):** Mobile drawer accessibility/focus management issues.
- **AG1-009/010 (Low):** Expected alias/category URLs return 404 (`/year/1st-year`, some question categories).
- **AG1-011/012/013 (Low):** C++ search relevance, PDF modal focus trap/restore, admin login head/main landmark.

## Admin Panel Results (Agent 2)

### What passed (code/static/safe checks)
- Admin app is lazy-loaded and separated from public layout (`/admin/*`).
- Admin guard logic exists: loading/unconfigured/forbidden states; non-admin/signed-out redirected to `/admin/login`.
- Admin routes present: login/dashboard/analytics/pdf-activity/channels.
- Firestore rules show deny-by-default posture with admin-token checks for admin reads/writes; schema validation for channels/analytics events; public read constraints for active channels.
- No private service-account/private key patterns found in source/dist scan.
- No obvious unsafe HTML sinks (`dangerouslySetInnerHTML`/`innerHTML`) found in inspected admin code.

### Key failures/issues
- **AG2-001 (High):** Admin login code bug (`cred.user` undefined) can break sign-in UX/block admin access.
- **AG2-002 (Medium):** PDF activity tables use wrong data destructuring shape (blank/undefined rows likely).
- **AG2-003 (Medium):** Missing security headers/CSP in deployment/config.
- **AG2-004 (Medium/Low risk):** Public analytics event creation allows unauthenticated spam/poisoning by design.
- **AG2-005 (Low):** Dead/unrouted/broken admin artifacts in source.

### Blocked admin tests
- Live admin login/logout, invalid-login UX verification, authenticated dashboard/analytics/PDF/channels rendering.
- Live CRUD for channels (safe test-record create/edit/delete) — no admin credentials; also mutation-avoidance.
- Firestore rule runtime verification with real identities/tokens.
- Browser UI screenshots/interaction for Agent 2 (browser tool disconnected).

## Security Results

### Confirmed
- Admin route guard and Firestore admin-claim checks are implemented (good baseline).
- No service-account/private key leakage found in scanned source/dist.
- Confirmed issue: admin login handler bug (AG2-001).
- Confirmed issue: missing security headers/CSP (AG2-003).
- Confirmed policy mismatch exposing compliance risk (AG1-001).

### Suspected / needs live confirmation
- AG2-001 may fully block real admin login (code-confirmed, live blocked).
- Analytics ingestion abuse/spam risk (rule/design-confirmed; real abuse not tested).
- Production 404/status/header behavior may differ from dev.

## Performance and Reliability

- No console errors or failed network requests observed on Agent 1 tested routes.
- SPA dev server returns HTTP 200 for unknown routes (404 UI rendered) — verify production status-code behavior.
- Vite build previously verified during redesign work (`npm run build` passed). No build was re-run as part of fix actions (none performed).

## Prioritized Recommendations (Fix phase — after approval)

1. **Critical/High first**
   - Fix admin sign-in bug in `src/lib/adminAuth.js` (`cred` -> `credential`) and test login flow.
   - Update Privacy Policy to match real auth/analytics/storage/data handling.
2. **High/Medium next**
   - Fix admin PDF Activity data mapping (`AdminPdfActivity.jsx`).
   - Add explicit route metadata for auth/account/admin routes.
   - Add security headers/CSP (Vercel/config) compatible with current integrations.
   - Fix responsive overflows (header, home, subject, guaranteed questions, sitemap).
   - Fix mobile drawer accessibility (focus trap, Escape, inert/aria-hidden).
3. **Medium/Low**
   - Improve search tokenization/ranking for `C++` and symbol queries.
   - Add modal focus management.
   - Clean dead/unrouted admin files or complete them safely.
   - Add aliases/redirects for expected year/question routes or adjust content/links.
4. **Process**
   - Provide test credentials/admin test account via secure env for authenticated QA.
   - Add automated Playwright smoke tests for public routes, auth redirect, admin guard, and responsive overflow checks.

## Deliverables

- `QA_REPORT.md` (this file)
- `AGENT_1_PUBLIC_USER_REPORT.md`
- `AGENT_2_ADMIN_SECURITY_REPORT.md`
- `BUG_TRACKER.md`
- `TEST_CASES.md`
- `test-results/` (`agent1-notes.txt`, `agent2-notes.txt`)

**No fixes were applied during this QA phase.**