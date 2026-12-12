# TEST CASES

**Project:** JNTUH Notes (Vite + React SPA)  
**Audit date:** 2026-12-12  
**Environment:** Local dev app (`http://localhost:5173/` responding; Agent 1 noted `127.0.0.1:5173` not reachable due IPv6 bind)  
**Legend:** PASS = executed and passed, FAIL = executed and failed, BLOCKED = could not execute, NOT TESTED = not executed

## Agent 1 — Public Website / User

| ID | Area | Test case | Result | Evidence / Notes |
|---|---|---|---|---|
| TC-A1-001 | Smoke | Home page loads (`/`) | PASS | Agent 1 route render check |
| TC-A1-002 | Navigation | Header/nav links navigate to valid routes | PASS | Agent 1 navigation/link checks |
| TC-A1-003 | Navigation | Footer links work (privacy/terms/sitemap/external) | PASS | External links include noopener/noreferrer |
| TC-A1-004 | Routing | Year pages `/years`, `/year/1..4` load | PASS | Agent 1 |
| TC-A1-005 | Routing | `/year/1st-year` alias behavior | FAIL | Renders not-found (AG1-009) |
| TC-A1-006 | Routing | Valid subject pages load | PASS | 54 internal subject links validated |
| TC-A1-007 | Routing | Invalid subject shows unavailable/not-found UI | PASS | `/subject/year1/does-not-exist` |
| TC-A1-008 | Routing | Unknown route shows 404 UI | PASS | `/definitely-not-a-page` |
| TC-A1-009 | Search | Search page loads and query works | PASS | `/search?q=DBMS` |
| TC-A1-010 | Search | Filters/reset work | PASS | PDF filter and reset observed |
| TC-A1-011 | Search | Empty/long/XSS-shaped input handled safely | PASS | No crash/XSS execution observed |
| TC-A1-012 | Search | "C++" relevance/ranking | FAIL | Over-broad results/ranking issue (AG1-011) |
| TC-A1-013 | Questions | `/questions/guaranteed` and `/questions/short` load | PASS | Agent 1 |
| TC-A1-014 | Questions | Other plausible category URLs (`important-questions`, `previous-question-papers`, `mid-1`, `mid-2`, `semester`) | FAIL | Render 404 (AG1-010) |
| TC-A1-015 | Auth UI | `/signin` renders and validates empty/invalid input | PASS | UI/validation observed |
| TC-A1-016 | Auth UI | `/signup` renders and validates required fields | PASS | Agent 1 |
| TC-A1-017 | Auth UI | `/forgot-password` renders | PASS | Agent 1 |
| TC-A1-018 | Auth routing | `/account` redirects unauthenticated user to sign-in with safe next param | PASS | `/signin?next=%2Faccount`; open-redirect guard rejects unsafe values |
| TC-A1-019 | Auth metadata | Auth pages have correct title/breadcrumb metadata | FAIL | "Page Not Found" title/breadcrumb (AG1-002) |
| TC-A1-020 | Auth live flow | Real sign-in with valid credentials | BLOCKED | TEST_USERNAME/TEST_PASSWORD not set |
| TC-A1-021 | Auth live flow | Real signup/create account | BLOCKED | No test credentials; avoid creating real accounts |
| TC-A1-022 | Auth live flow | Forgot password reset email flow | BLOCKED | No test account / live mail flow not executed |
| TC-A1-023 | User dashboard | Authenticated `/account` dashboard/profile/settings | BLOCKED | No authenticated session |
| TC-A1-024 | UI/A11y | Mobile sidebar keyboard behavior (focus trap/Escape/focus restore) | FAIL | Closed drawer focusable; no Escape close/focus management (AG1-008) |
| TC-A1-025 | UI/A11y | PDF preview modal focus trap/return | FAIL | Focus not trapped/restored (AG1-012) |
| TC-A1-026 | Responsive | Mobile/tablet/desktop overflow checks (key pages) | FAIL | Header/home/subject/questions/sitemap overflow issues (AG1-003/004/005/006/007) |
| TC-A1-027 | Theme | Theme toggle/persistence | PASS | `ln:theme` persistence observed |
| TC-A1-028 | Console/network | Console errors / failed requests on tested public routes | PASS | No console errors or failed requests observed |
| TC-A1-029 | SEO/content | Privacy policy accuracy vs actual app behavior | FAIL | Contradicts auth/analytics/storage reality (AG1-001) |
| TC-A1-030 | SEO/content | 404 behavior/status in dev | PASS (UI) / INFO | UI renders 404; dev SPA returns HTTP 200 (AG1-014) |

## Agent 2 — Admin Panel / Security

| ID | Area | Test case | Result | Evidence / Notes |
|---|---|---|---|---|
| TC-A2-001 | Admin routing | `/admin/*` lazy-loaded and separated from public layout | PASS | Code inspection (`App.jsx`, `AdminApp.jsx`) |
| TC-A2-002 | Admin routing | Admin route map (`login`, dashboard, analytics, pdf-activity, channels, fallback) | PASS | Code inspection |
| TC-A2-003 | Auth guard | Unauthenticated access to protected admin route redirects to `/admin/login` | BLOCKED (live) / PASS (code) | RequireAdmin logic confirmed; browser UI not visually confirmed |
| TC-A2-004 | Auth guard | Unauthorized/non-admin user is denied | BLOCKED (live) / PASS (code) | Guard checks `admin` claim/status; no non-admin test identity |
| TC-A2-005 | Admin login page | `/admin/login` loads | PASS (shell) | HTTP 200 SPA shell via localhost; browser render not captured |
| TC-A2-006 | Admin login flow | Valid admin login | BLOCKED | No admin credentials (`TEST_USERNAME/TEST_PASSWORD` not set) |
| TC-A2-007 | Admin login flow | Invalid login handling (safe) | BLOCKED | No credentials/session; avoid brute-force attempts |
| TC-A2-008 | Admin login bug | Sign-in success path returns valid user object | FAIL | `cred.user` undefined in `signInAdmin` (AG2-001) |
| TC-A2-009 | Admin dashboard | Dashboard loads with real data | BLOCKED | No admin session |
| TC-A2-010 | Admin analytics | Analytics page renders and data loads | BLOCKED | No admin session |
| TC-A2-011 | Admin PDF activity | PDF activity tables render subject/year rows correctly | FAIL | Object/tuple mismatch (AG2-002) |
| TC-A2-012 | Admin channels CRUD | List/create/edit/hide/delete channel (safe test record) | BLOCKED | No admin session; would mutate data |
| TC-A2-013 | Channels validation | Invalid URL/empty name blocked | PASS (code) | Validation in UI + Firestore rules |
| TC-A2-014 | Security headers | CSP/security headers present | FAIL | Missing in vercel/index config (AG2-003) |
| TC-A2-015 | Secrets exposure | No private keys/service account secrets in source/dist | PASS | Pattern scan; no private keys found |
| TC-A2-016 | Secrets/config | Firebase web API key exposure review | PASS (expected) / INFO | Public Firebase web config key in bundle; no private secret leak found |
| TC-A2-017 | Firestore rules | Admin-only reads/writes and public event/channel constraints | PASS (static review) | Rules enforce admin token checks and schema constraints |
| TC-A2-018 | Firestore rules runtime | Live rule enforcement with admin/non-admin identities | BLOCKED | No test identities/tokens |
| TC-A2-019 | XSS review | No unsafe HTML sinks in admin UI | PASS (code review) | No `dangerouslySetInnerHTML`/`innerHTML` sinks found |
| TC-A2-020 | Open redirect | Login redirect uses internal route state | PASS (code review) | No query-param external redirect sink found |
| TC-A2-021 | Admin artifacts | Unrouted/broken admin files | FAIL | Dead/broken files present (AG2-005) |
| TC-A2-022 | Storage security | Storage rules/config present | NOT TESTED / INFO | No storage rules/config found; no storage usage observed (AG2-006) |

## Blocked Test Summary (Honest)

Blocked due to missing credentials/environment/tooling constraints:
- Real user sign-in/sign-up/password-reset live flows (no `TEST_USERNAME`/`TEST_PASSWORD`)
- Authenticated `/account` user dashboard tests
- Authenticated admin login/logout and all live admin CRUD/data screens
- Live Firestore rule verification with real identities
- Full browser screenshot/UI evidence for Agent 2 (browser tool disconnected)

No test was marked PASS without execution or code-evidence review. Live-authenticated tests are explicitly marked BLOCKED.