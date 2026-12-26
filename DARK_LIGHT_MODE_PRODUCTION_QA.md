# Dark / Light Mode — Production Visual QA

**Phase:** 10 (Production visual QA — read-only)  
**Date:** 2026-12-18  
**Site:** https://jntuh-notes.vercel.app  
**Deployed commit:** `99ba0160299a204bfb11f0b4a82046d01c3c5105`  
**Method:** Cursor IDE browser + CDP computed-style probes + screenshots  
**Restrictions honored:** No source edits, commits, pushes, deploys, Firebase/auth changes, or unauthorized admin access

Screenshots: `DARK_LIGHT_MODE_PRODUCTION_SCREENSHOTS/`

---

## 1. Overall verdict

### **PASS** (with blocked authenticated-admin surfaces)

Public and admin-login surfaces render correctly in Light and Dark Mode on production. Theme toggle, `ln:theme` persistence across navigation/reload, cards/filters/auth Google button, and dark active chips behave as expected. No high-severity light-surface leaks found on probed routes.

**Not claimed:** authenticated admin dashboard/charts/tables (BLOCKED). This phase is production visual verification only — not a fix pass.

---

## 2. Test matrix

| # | Test case | Expected | Actual | Result | Evidence |
|---|-----------|----------|--------|--------|----------|
| T1 | Homepage Light — body/cards/header/sidebar readable | White/light surfaces, navy text, primary CTAs | Body `rgb(255,255,255)`; year/header/sidebar themed; toggle “Switch to dark” | **PASS** | `01-home-desktop-light.png` + probe |
| T2 | Homepage Dark — no stuck white cards | Navy body/cards, light text | Body `rgb(18,21,66)`; year cards dark navy; `whiteCardLeaks=[]` | **PASS** | `02-home-desktop-dark.png` |
| T3 | Homepage theme toggle Light→Dark | Immediate theme + storage | `data-theme=dark`, `ln:theme=dark`, primary `#7b86ff` | **PASS** | CDP |
| T4 | Sign-in Dark — card, Google btn, inputs | Dark navy card; Google not white-on-dark leak | Card/Google `rgb(25,29,79)`; Google text near-white; theme persisted from home | **PASS** | `03-signin-desktop-dark.png` |
| T5 | Sign-up Dark — same auth chrome | Same as sign-in dark | Card/Google match sign-in dark tokens | **PASS** | `04-signup-desktop-dark.png` |
| T6 | Sign-in Light — Google/card baseline | White card; Google white/navy | Card white; Google `rgb(255,255,255)` / navy text; persisted light after admin light set | **PASS** | `10-signin-desktop-light.png` |
| T7 | Subject listing `/years` Dark | Year cards dark, readable | 4 cards `rgb(25,29,79)`; no white leaks | **PASS** | `05-years-desktop-dark.png` |
| T8 | Subject listing `/year/2` Dark | Subject cards dark | 12 cards dark navy; no white leaks | **PASS** | `07-subjects-desktop-dark.png` |
| T9 | Search results `?q=DBMS` Dark | Filters/results readable; no white panels | Body navy; selects `rgb(25,29,79)`; `whiteLeaks=0`; 16 results shown | **PASS** | `06-search-desktop-dark.png` |
| T10 | Active chips Dark (prod CSS) | Active ≠ idle; white text on primary | Idle `#191d4f`; active `#7b86ff` / white | **PASS** | CDP probe on prod |
| T11 | Active chips Light | Idle white; active `#525fe1` | Confirmed | **PASS** | CDP |
| T12 | Admin login Dark (public form only) | Dark card/inputs; readable | Card/input navy; submit `#7b86ff` | **PASS** | Probe (+ `08-admin-login-desktop-dark.png`; capture limited) |
| T13 | Admin login Light | Light card/inputs | Body/card white; inputs light borders | **PASS** | Probe (+ `09-admin-login-desktop-light.png`; capture limited) |
| T14 | Theme persistence after reload | Stored theme survives refresh | After light set + reload `/admin/login`: `stored=light`, body white | **PASS** | CDP |
| T15 | SPA persistence across routes | Dark survives home→signin→signup→years→search→year/2 | Toggle remained “Switch to light mode” throughout dark run | **PASS** | Navigation trail |
| T16 | Mobile 390 Home Light | Hamburger; no overflow; light readable | Hamburger present; `overflowX=false`; light before toggle | **PASS** | Styles (+ note on shot timing) |
| T17 | Mobile 390 Home Dark | Dark hero/header; no overflow | Body navy; hero white text; sun toggle; `overflowX=false` | **PASS** | `12-home-mobile-dark.png` (also `11-*` captured post-toggle) |
| T18 | Header / sidebar / footer Dark | Readable chrome | Header/sidebar/footer probed dark on home; footer `rgb(18,21,66)` | **PASS** | Home dark probe |
| T19 | Console errors during session | No app errors | Hooked `console.error` / `error` / rejections: empty on instrumented pages | **PASS** | CDP `__p10` |
| T20 | Authenticated `/admin/dashboard` (+ charts/tables/modals) | N/A without admin auth | Not accessed (policy) | **BLOCKED** | — |

---

## 3. Special checks

| Area | Light | Dark | Notes |
|------|-------|------|-------|
| Header + theme toggle | Pass | Pass | Labels correct; glass/token surfaces |
| Sidebar | Pass | Pass | Active Home pill readable both themes |
| Cards | Pass | Pass | Year/subject cards; no white leaks in dark |
| Search filters | — | Pass | Dark select surfaces |
| Active chips | Pass | Pass | VQA-H1 fix live on production |
| Auth Google button | Pass | Pass | Dark navy (not light white leak) |
| Footer | Pass | Pass | Matches body theme on home |
| Admin login form | Pass | Pass | Public login only |

---

## 4. Bugs found

| Severity | ID | Finding |
|----------|-----|---------|
| — | — | **No production theme defects found** on accessible routes in this pass |

### Limitations / notes (not scored as FAIL)

1. **Screenshot framing:** Many desktop captures crop to sidebar/header (browser panel); style probes and mobile hero shots compensate.
2. **Admin login PNGs:** `08`/`09` captures were mostly solid fills — rely on computed styles for those rows.
3. **Mobile light PNG:** File `11-home-mobile-light.png` was taken after the dark toggle in the same turn; light mobile verified via styles before toggle. Prefer `12-home-mobile-dark.png` for dark visual evidence.
4. **Search suggestion chips:** Not present on results view (`chipCount=0`); active-chip proof used injected `.chip.is-active` against production CSS.
5. **Authenticated admin UI:** Explicitly **BLOCKED**.

---

## 5. Screenshot index

| File | Content |
|------|---------|
| `01-home-desktop-light.png` | Home sidebar light |
| `02-home-desktop-dark.png` | Home sidebar dark |
| `03-signin-desktop-dark.png` | Sign-in chrome dark |
| `04-signup-desktop-dark.png` | Sign-up header/sidebar dark |
| `05-years-desktop-dark.png` | Years listing dark |
| `06-search-desktop-dark.png` | Search DBMS dark |
| `07-subjects-desktop-dark.png` | `/year/2` subjects dark |
| `08-admin-login-desktop-dark.png` | Admin login (limited capture) |
| `09-admin-login-desktop-light.png` | Admin login light (limited capture) |
| `10-signin-desktop-light.png` | Sign-in light chrome |
| `11-home-mobile-light.png` | Mobile home (timing: dark) |
| `12-home-mobile-dark.png` | Mobile home dark hero |

---

## 6. Recommendation

Production commit `99ba016` theme behaviour is **acceptable for release** on tested public + admin-login surfaces. Optional follow-up (out of scope): authenticated admin dashboard visual pass with credentials; replace limited screenshot frames with fuller main-content captures.

**No fixes applied in Phase 10.**
