# BUG TRACKER

Consolidated issues from Agent 1 (Public/User QA) and Agent 2 (Admin/Security QA).  
**Audit date:** 2026-12-12  
**Status:** Testing-only audit (no fixes applied)

## Summary

| Severity | Count |
|---|---:|
| Critical | 0 |
| High | 2 |
| Medium | 9 |
| Low | 7 |
| Informational | 6 |
| **Total** | **24** |

## Issues

| Bug ID | Severity | Status | Agent | Module / Route | Title | Evidence (summary) | Recommended fix |
|---|---|---|---|---|---|---|---|
| AG1-001 | High | Confirmed | Agent 1 | Legal / `privacy-policy` (`src/pages/PrivacyPolicy.jsx`, `src/lib/analytics.js`, `src/lib/userAuth.js`, `src/context/AuthContext.jsx`) | Privacy Policy contradicts actual data practices (claims no accounts/analytics/only 1 storage key, but app uses Firebase Auth/Firestore + GA4 + local tracking keys) | Agent 1 code+runtime review; policy text vs actual auth/analytics/storage behavior | Update privacy policy to accurately disclose auth, Firestore profile data, GA4, first-party analytics events, cookies/storage keys, retention/opt-out/contact details |
| AG2-001 | High | Confirmed (code) / live-blocked | Agent 2 | Admin auth / `/admin/login` (`src/lib/adminAuth.js`) | `signInAdmin` returns undefined `cred.user` after successful Firebase sign-in | `const credential = await signInWithEmailAndPassword(...); return cred.user;` (`cred` undefined). `AdminLogin.jsx` catches and shows sign-in failure | Change to `return credential.user;` (or return void) and add auth-flow test |
| AG1-002 | Medium | Confirmed | Agent 1 | SEO/meta / `/signin`, `/signup`, `/forgot-password`, `/account` (`src/lib/meta.js`) | Auth/account routes fall through to not-found metadata (title "Page Not Found", breadcrumb "Page not found") | Agent 1 observed titles/breadcrumbs on auth routes; `describeRoute()` missing cases | Add explicit route descriptors for signin/signup/forgot-password/account in `describeRoute()` |
| AG1-003 | Medium | Confirmed | Agent 1 | Responsive header / global layout | Header overflows horizontally around 721–860px widths | Agent 1 viewport/DOM overflow measurements | Adjust header/nav CSS breakpoints/wrapping so actions fit without horizontal overflow |
| AG1-004 | Medium | Confirmed | Agent 1 | Responsive subject page / `/subject/:groupId/:folderId` | Long Google Drive URLs/content cause subject-page horizontal overflow on small phones (320–375px) | Agent 1 overflow measurement on subject pages | Constrain/wrap long URLs and resource rows (`overflow-wrap:anywhere`, min-width fixes) |
| AG1-005 | Medium | Confirmed | Agent 1 | Responsive questions / `/questions/guaranteed` | Guaranteed-question rows overflow to ~460px on 320–375px screens | Agent 1 DOM overflow measurement | Make question rows wrap/stack on mobile; avoid fixed/min widths causing overflow |
| AG1-006 | Medium | Confirmed | Agent 1 | Responsive home / `/` | Homepage overflows at 320px (54px) and 375px (2px) | Agent 1 DOM overflow measurement | Fix overflowing hero/search/counter elements at small widths |
| AG1-008 | Medium | Confirmed | Agent 1 | Accessibility / mobile sidebar (`src/components/Sidebar.jsx`, layout) | Closed mobile drawer remains keyboard-focusable; Escape doesn't close; focus not moved/trapped/restored | Agent 1 keyboard interaction test | Add inert/aria-hidden+tabindex management when closed, Escape handler, focus trap/restore |
| AG2-002 | Medium | Confirmed (code) | Agent 2 | Admin PDF activity / `/admin/pdf-activity` (`src/pages/admin/AdminPdfActivity.jsx`, `src/lib/analyticsQuery.js`) | PDF subject/year tables destructure objects as arrays, rendering blank/undefined rows | `aggregate()` returns `{subject,count}` / `{yearName,count}` but UI maps `[subject,count]` | Map object properties (`row.subject`, `row.count`, `row.yearName`) |
| AG2-003 | Medium | Confirmed (config) | Agent 2 | Security headers / hosting (`vercel.json`, `index.html`) | Missing security headers/CSP (no CSP/X-Content-Type-Options/Referrer-Policy/Permissions-Policy/frame protection/HSTS) | `vercel.json` only has cleanUrls+rewrite; no CSP meta | Add baseline security headers via hosting config; add CSP compatible with Firebase/GA/fonts |
| AG2-004 | Medium | Suspected design risk (confirmed by rules review) | Agent 2 | Analytics data integrity / Firestore rules (`firestore.rules`, `src/lib/analytics.js`) | Unauthenticated `analyticsEvents` create allowed by design (spam/poisoning risk) | Rules allow public create when schema-valid; no App Check/rate limiting in repo | Add App Check/rate limiting/server-side ingestion or tighter constraints/monitoring |
| AG1-007 | Low | Confirmed geometry (visual clipping suspected) | Agent 1 | Responsive sitemap / `/sitemaps` | Site-map rows extend past viewport and are clipped on small phones | Agent 1 overflow measurement; body overflow-x hidden | Allow wrapping/stacking for sitemap rows/links on mobile |
| AG1-009 | Low | Confirmed | Agent 1 | Routing / `/year/:yearId` | `/year/1st-year` renders not-found (only numeric `/year/1`-`/year/4` supported) | Agent 1 route test | Add alias redirects or support slug IDs; update links if any |
| AG1-010 | Low | Confirmed (possibly by design) | Agent 1 | Routing/content / `/questions/:category` | Several plausible question category URLs return not-found; only `guaranteed` and `short` exist | Agent 1 tested category URLs | Add route aliases/content pages or redirect legacy/expected categories to available content |
| AG1-011 | Low | Confirmed | Agent 1 | Search relevance / `/search` (`src/lib/search.js`) | Searching "C++" is over-broad/poorly ranked (`+` normalization issue) | Agent 1 search result check | Improve tokenization/ranking for symbols like C++ and prioritize exact subject matches |
| AG1-012 | Low | Confirmed | Agent 1 | Accessibility / PDF modal | PDF preview modal lacks focus trap and does not return focus to opener | Agent 1 keyboard/focus test | Add focus trap, initial focus, Escape handling (if missing), and restore focus on close |
| AG1-013 | Low | Confirmed | Agent 1 | Admin SEO/accessibility / `/admin/login` | Admin login keeps generic/homepage title context and lacks main landmark | Agent 1 route/head check | Set admin-specific title/metadata and ensure `<main>` landmark |
| AG2-005 | Low | Confirmed | Agent 2 | Admin code hygiene / `src/pages/admin/*` | Dead/unrouted/broken admin artifacts present (`AdminAlerts.jsx`, `AdminScrape.jsx`, `pages/admin/AdminLayout.jsx` empty; `AdminDashboard.original.jsx` legacy; `AdminIngest.jsx` unrouted and imports missing staging-auth exports) | File/code inspection | Remove or finish/fix unused admin files; avoid shipping broken dead routes/components |
| AG2-006 | Low | Observation | Agent 2 | Firebase config / storage | No Firebase Storage rules file present (no storage usage observed) | Repo inspection (`firebase.json`, no `storage.rules`) | Add explicit storage rules/config when storage is introduced; document current state |
| AG2-007 | Informational | Observation | Agent 2 | SEO / admin routes | Admin routes get generic notfound metadata before runtime `noindex,nofollow` hook runs | `meta.js`/`seo.js` fallback + runtime hook | Add explicit admin route metadata handling for initial head/crawlers |
| AG1-014 | Informational | Observation | Agent 1 | SPA routing/dev server | All SPA routes return HTTP 200 in dev, including not-found routes | Agent 1 HTTP observation | Ensure production hosting serves proper 404 status where required (Vercel SPA rewrite behavior to verify) |
| AG1-015 | Informational | Observation | Agent 1 | Theme | Theme comment says dark default but actual default is light | Code/behavior mismatch noted by Agent 1 | Align comment/default behavior/documentation |
| AG1-016 | Informational | Observation | Agent 1 | Content/copy / `/questions/short` | Short-questions notice has awkward casing/punctuation and only one published set | Agent 1 content review | Polish copy and clarify availability |
| AG1-017 | Informational | Observation | Agent 1 | Footer consistency | "Follow us / WhatsApp" appears inconsistently across pages | Agent 1 page comparison | Make footer/social block placement consistent by design |
| AG2-OBS-1 | Informational | Observation | Agent 2 | Secrets/config | Firebase web API key appears in built bundle (expected for Firebase web config) but no private service-account keys found | Dist/source pattern scan | Keep rules strict, restrict API key where possible, use App Check/monitoring |

## Notes

- No fixes were applied during this audit.
- Authenticated user/admin flows were largely blocked because `TEST_USERNAME`/`TEST_PASSWORD` were not set and no admin credentials were provided.
- Agent 2 browser UI evidence was limited by disconnected browser tooling; admin runtime checks were partly code-level/static.
