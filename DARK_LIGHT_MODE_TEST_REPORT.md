# Dark / Light Mode Test Report — JNTUH Notes

**Phase:** 5 (Visual / functional theme QA) + **5.2** (VQA-H1 regression)  
**Date:** 2026-12-18  
**Build under test:** local `vite preview` of current WIP `dist` (`http://127.0.0.1:4174/` — 4173 was occupied)  
**Source changes during Phase 5 / 5.2 QA:** **None** (testing only; VQA-H1 CSS fix landed in Phase 5.1)  
**WIP preserved:** Yes

---

## 1. Method

| Item | Detail |
|------|--------|
| Server | `npm run preview -- --host 127.0.0.1 --port 4173` |
| Browser | Cursor IDE browser + CDP (`Runtime.evaluate`, `Page.captureScreenshot`) |
| Desktop | Emulated `1440 × 900` |
| Mobile | Emulated `390 × 844` |
| Theme checks | `data-theme`, `localStorage['ln:theme']`, computed `background-color` / `color` / borders |
| Screenshots | `theme-test-screenshots/phase5/` (+ prior artefacts in `theme-test-screenshots/`) |

**Honesty rule:** Only routes listed as **Tested** were opened in this session. Probes (injected DOM) are labeled separately from live route tests.

---

## 2. Toggle & persistence

| Scenario | Result |
|----------|--------|
| Default / stored light load | Pass — `data-theme="light"`, toggle “Switch to dark mode” |
| Toggle to dark | Pass — immediate page theme change; `ln:theme="dark"` |
| Navigate SPA routes while dark | Pass — `/signin`, `/signup`, `/search`, subject, `/admin/login` kept dark |
| Set light + navigate home | Pass — remained light (`stored=light`) |
| Mobile toggle dark | Pass — body `rgb(18,21,66)`, `stored=dark` |

FOUC script path not instrumented with network timing; no wrong-theme flash observed on navigations after preference set.

---

## 3. Route matrix

| Route | Light | Dark | Status | Notes |
|-------|-------|------|--------|-------|
| `/` | Tested | Tested | **Pass** | Body/cards/header/sidebar readable; desktop + mobile |
| `/signin` | Partial (styles via prior dark + persistence) | Tested | **Pass** | Google btn, inputs, card token colours confirmed in dark |
| `/signup` | Not fully screenshot | Tested (form loaded dark) | **Pass** | Google + fields present; theme persisted |
| `/search` (+ `?q=DBMS`) | Not re-shot light | Tested | **Pass** | Search input/results/filters readable in dark |
| `/subject/year2/…` (DBMS) | Not re-shot light | Tested | **Pass** | Doc cards dark navy; **no nested `.folder-group`** on this subject |
| `/admin/login` | Tested | Tested (styles + prior shot) | **Pass** | Login card/inputs themed; dual-layer probes OK |
| `/admin/dashboard` (+ analytics/pdf/channels) | — | — | **Blocked** | Requires admin Firebase auth; not signed in |
| `/admin` ingest modal | — | — | **Blocked** | `AdminIngest` not mounted in `AdminApp` routes |
| `/alerts`, `/alerts/:id` | — | — | **Blocked** | Pages exist but **not registered** in `App.jsx` routes |
| `/account` | — | — | **Blocked** | Protected; needs user session |
| Consent banner (live) | — | — | **Blocked** | Only when `VITE_REQUIRE_CONSENT=true`; CSS probed instead |
| `/years`, `/questions/*`, legal, sitemap, 404 | — | — | **Untested** this session | Prior screenshot artefacts exist for some dark pages |

---

## 4. Priority feature results

### Admin dual CSS layers

- Probed detached `.admin-shell`, `.admin-stat`, `.admin-table th/td` under `data-theme="dark"`.
- Results matched tokens: shell `rgb(18,21,66)`, stat card `rgb(25,29,79)`, th muted `rgb(31,35,88)` / text `rgb(212,215,234)`, td text near-white.
- **Verdict:** Refresh layer is token-safe in dark; authenticated dashboard widgets still **Blocked** for live visual proof.

### Auth / Google Sign-In

- Dark `/signin`: Google button `bg rgb(25,29,79)`, text near-white, border `rgb(74,79,136)`; inputs `rgb(31,35,88)`.
- Compared with prior `theme-test-screenshots/signin-dark.png` — consistent dark navy card + Google CTA (no light “white button” leak).
- Google OAuth popup / success path **not** exercised (auth behaviour out of theme QA scope).

### Consent banner

- Injected `.consent-banner` under dark: card surface `rgb(25,29,79)`, text `rgb(212,215,234)`, `position:fixed`.
- Live env-gated banner **not** observed.

### FileTree folder summary

- Live DBMS subject: `folderCount = 0` (flat files only).
- Injected `<details class="folder-group"><summary>` under dark: summary `bg rgb(31,35,88)`, text near-white, `display:flex`.
- Live nested-folder subject **Untested**.

### Alert chips `.is-active` / VQA-H1

- Alert routes **Blocked** (not in router) — regression used injected `.chip` / `.qs-chip-count` probe on `/search` plus live suggestion chips.
- **Phase 5 finding (historical):** dark `:root[data-theme="dark"] .chip` overrode `.chip.is-active` → active indistinguishable.
- **Phase 5.1 fix:** dark `.chip:hover` / `.chip.is-active` (+ count) rules in `global.css`.
- **Phase 5.2 regression:** **PASS** (see §8).

---

## 5. Mobile / desktop

| Check | Result |
|-------|--------|
| Desktop 1440 light/dark home | Pass |
| Mobile 390 light — hamburger visible, no horizontal overflow | Pass |
| Mobile 390 dark — theme applied, no overflow | Pass |

---

## 6. Screenshots (this session)

Saved under `theme-test-screenshots/phase5/`:

| File | Content |
|------|---------|
| `01-home-desktop-light.png` | Home chrome (panel crop) |
| `02-home-desktop-dark.png` | Home chrome dark |
| `03-signin-dark-auth-card.png` | Sign-in card dark (clipped) |
| `04-admin-login-dark.png` | Admin login capture (limited frame) |
| `05-admin-login-light.png` | Admin login card light |
| `06-mobile-home-light.png` | Mobile home light |
| `07-mobile-home-dark.png` | Mobile home dark |
| `vqa-h1-chips-light.png` | Phase 5.1 light idle/active |
| `vqa-h1-chips-dark.png` | Phase 5.1 dark idle/active |
| `vqa-h1-r52-desktop-light.png` | Phase 5.2 desktop light (+ counts) |
| `vqa-h1-r52-desktop-dark.png` | Phase 5.2 desktop dark (+ counts) |
| `vqa-h1-r52-desktop-dark-hover.png` | Phase 5.2 dark forced `:hover` |
| `vqa-h1-r52-mobile-light.png` | Phase 5.2 mobile 390 light |
| `vqa-h1-r52-mobile-dark.png` | Phase 5.2 mobile 390 dark |

Supporting prior artefacts: `signin-dark.png`, `admin-dark.png`, `mobile-home-*.png`, `search-dark.png`, etc.

---

## 7. Final QA verdict

### **PASS** (VQA-H1 closed in 5.1; confirmed 5.2)

Core public surfaces, auth forms, search, subject cards, admin login, toggle persistence, and mobile layouts work in both themes for tested routes. Dark active chips are distinguishable after the 5.1 specificity fix.

**Remaining blocked coverage (unchanged):** authenticated admin dashboard/charts/tables/modals; live Alert Radar routes; live consent banner; nested FileTree on a real subject.

No source files were modified during Phase 5 or Phase 5.2.

---

## 8. Phase 5.2 — VQA-H1 regression

**Scope:** Focused chip visual regression only. No unrelated source edits. Preview: `http://127.0.0.1:4174/search`.

### Results

| Check | Result |
|-------|--------|
| Light idle / active / hover | **Pass** — idle white+navy; active/hover `rgb(82,95,225)` + white |
| Dark idle / active / hover | **Pass** — idle `#191d4f` / `#f3f4ff`; active/hover `#7b86ff` (`--ed-primary`) + white (hover via `CSS.forcePseudoState`) |
| Quick-search `.qs-chip-count` | **Pass** — idle muted token; active/hover `rgba(255,255,255,0.2)` + white in both themes |
| Theme switch while `.is-active` | **Pass** — class retained; remained distinguishable across light↔dark×2 |
| Mobile 390 + desktop | **Pass** — chips wrap; no horizontal overflow; active clear in both themes |
| Specificity conflict | **Pass** — dark `.chip.is-active` / `.chip:hover` rules present; beat dark `.chip` |
| Light Mode regression | **Pass** — matches pre-fix baseline (`#fff` idle, `#525fe1` active) |
| Console errors | **Pass** — none captured during probe |
| `npm run build` | **Pass** |
| `git diff --check` | **Pass** (exit 0; CRLF warnings only) |

### Settled computed styles (post double-rAF)

| Theme | Idle | Active |
|-------|------|--------|
| Light | `rgb(255,255,255)` / navy text | `rgb(82,95,225)` / white |
| Dark | `rgb(25,29,79)` / `#f3f4ff` | `rgb(123,134,255)` / white |

Compared against Phase 5.1 screenshots (`vqa-h1-chips-*.png`); 5.2 captures reconfirm the same contrast. No commit / push / deploy.
