# Dark / Light Mode — Visual QA Report

**Phase:** 5  
**Date:** 2026-12-18  
**Companion:** `DARK_LIGHT_MODE_TEST_REPORT.md`  
**Environment:** WIP build via `http://127.0.0.1:4173/`  
**Policy:** Testing only — no source edits, no commits

---

## 1. Executive verdict

**PASS WITH ISSUES**

Dark and light themes are largely consistent on public pages, authentication forms, search, subject document cards, and admin login. Theme toggle and `ln:theme` persistence behave correctly on desktop and mobile.

One **High** CSS regression remains for dark active chips. Authenticated admin dashboards and Alert Radar could not be fully exercised in-browser.

---

## 2. What was visually verified

### Confirmed good (both themes unless noted)

| Area | Observation |
|------|-------------|
| Home hero / counters / year cards | Dark navy page `rgb(18,21,66)`, cards `rgb(25,29,79)`, titles near-white |
| Sidebar | Glass/navy surfaces; active Home pill readable in both themes |
| Header / theme toggle | Light glass vs dark translucent controls; sun/moon labels correct |
| Search results + filter selects | Dark surfaces/borders; no white “stuck” panels observed |
| Sign-in / Sign-up | Google button, divider, inputs, labels readable in dark (card clip + prior full page shot) |
| Admin login | Light white card; dark navy card/inputs; matches token expectations |
| Mobile 390px | Menu button present; **no horizontal overflow** light or dark |

### Admin dual CSS layers (priority)

Detached probes under dark theme:

| Selector | Computed | Expected |
|----------|----------|----------|
| `.admin-shell` | bg `rgb(18,21,66)` | `--color-background` dark |
| `.admin-stat` | bg `rgb(25,29,79)`, border `rgb(52,56,106)` | card tokens |
| `.admin-table th` | bg `rgb(31,35,88)`, color `rgb(212,215,234)` | muted / body |
| `.admin-table td` | color near-white | foreground |

**Conclusion:** EduLeb refresh block no longer forces light hex onto dark stats/tables in cascade probes.  
**Gap:** Live `/admin/dashboard` charts, side nav, activity tables, and modals remain **Blocked** without admin credentials. `AdminIngest` preview modal is also **Blocked** (component not routed in `AdminApp.jsx`).

---

## 3. Before / after comparison

| Asset | Role |
|-------|------|
| Prior `theme-test-screenshots/01-home-light.png`, `02-home-dark.png` | Pre/earlier full-page home references |
| Prior `signin-dark.png`, `admin-dark.png` | Auth + admin login dark baselines |
| New `phase5/03-signin-dark-auth-card.png` | Post-WIP Google + form surfaces |
| New `phase5/05-admin-login-light.png` | Post-WIP light admin login |

**Findings from comparison:**

- Sign-in dark still uses deep navy card (not a white Google button on dark). Aligns with Phase 3 tokenisation intent.
- Admin login dark prior shot shows yellow accent mark; current token path uses semantic accent (brand mark colour shift is intentional token reuse, not a light-mode leak).
- Home light remains white page / navy text; home dark remains navy page / light text — no regression to light backgrounds in dark mode on tested routes.

Pixel-diff tooling was not run; comparison is visual + computed-style based.

---

## 4. Remaining issues (severity)

### High

| ID | Issue | Evidence | Suggested fix (do not apply in Phase 5) |
|----|-------|----------|----------------------------------------|
| **VQA-H1** | Dark mode active chip looks identical to idle chip | Probe: dark `.chip.is-active` bg stayed `rgb(25,29,79)` vs light active `rgb(82,95,225)`. Rule `:root[data-theme="dark"] .chip` beats `.chip.is-active` | Add `:root[data-theme="dark"] .chip.is-active` (or raise specificity / move dark chip rule before active) |

### Medium

| ID | Issue | Evidence |
|----|-------|----------|
| **VQA-M1** | Nested FileTree summary not proven on a live subject | DBMS subject `folderCount=0`; CSS-only inject looked correct |
| **VQA-M2** | Consent banner not seen live | Env-gated; injected styles OK in dark |
| **VQA-M3** | Admin dual-layer maintenance risk | Cascade still dual; token-safe but harder to reason about |

### Low

| ID | Issue | Evidence |
|----|-------|----------|
| **VQA-L1** | Some Cursor panel screenshots cropped to sidebar | Mitigated with CDP clipped captures |
| **VQA-L2** | PDF iframe chrome | Out of scope; not themed |
| **VQA-L3** | Untested public routes this session | years / questions / legal / sitemap / 404 |

### Blocked (not failures of theme CSS)

| ID | Blocker |
|----|---------|
| **VQA-B1** | Admin dashboard / analytics / pdf-activity / channels require admin auth |
| **VQA-B2** | Alert Radar UI not routed in `App.jsx` |
| **VQA-B3** | Account page requires signed-in user |
| **VQA-B4** | Live consent requires `VITE_REQUIRE_CONSENT=true` |

---

## 5. Screenshots index

### This session (`theme-test-screenshots/phase5/`)

1. `01-home-desktop-light.png`  
2. `02-home-desktop-dark.png`  
3. `03-signin-dark-auth-card.png`  
4. `04-admin-login-dark.png`  
5. `05-admin-login-light.png`  
6. `06-mobile-home-light.png`  
7. `07-mobile-home-dark.png`  

### Useful prior captures (`theme-test-screenshots/`)

- `signin-dark.png`, `admin-dark.png`, `search-dark.png`, `mobile-home-light.png`, `mobile-home-dark.png`, `01-home-light.png`, `02-home-dark.png`

---

## 6. Recommendation

1. **Approve a small Phase 3.x fix** for **VQA-H1** (dark `.chip.is-active` specificity) before release.  
2. Optionally re-run visual QA for: nested folder subject, live consent, and authenticated admin dashboard (with credentials provided).  
3. Do **not** commit until the High chip issue is fixed (or explicitly accepted).  

**Overall:** Theme WIP is visually solid for primary public + auth + admin-login surfaces; one High dark-mode control-state bug remains.
