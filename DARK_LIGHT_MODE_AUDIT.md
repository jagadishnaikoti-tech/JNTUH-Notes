# Dark / Light Mode Audit — JNTUH Notes

**Phase:** 2 (Audit only — no source changes)  
**Date:** 2026-12-18  
**Branch:** `main`  
**Basis:** Working tree including existing uncommitted WIP (preserved)

---

## 1. Executive summary

Theme architecture is sound (`data-theme` on `<html>`, tokens in `tokens.css`, toggle + `localStorage` persistence, FOUC script). Prior WIP already tokenized many public surfaces in `global.css` and added auth/admin dark overrides.

Remaining risk is concentrated in:

1. **Hardcoded light surfaces that still win in base CSS** (especially translucent white header/sidebar controls, Google button, admin EduLeb override block).
2. **Admin CSS cascade conflict** — tokenized rules (lines 1–948) are partially overwritten by a later hardcoded “EduLeb refresh” block (lines 950+).
3. **Missing component styles** — consent banner has no CSS; chip active state and folder `<summary>` lack dedicated theme-aware rules.
4. **Native / third-party chrome** — PDF iframe and browser form controls rely on `color-scheme` only.

No `DARK_LIGHT_MODE_*` reports existed before this audit. This document is the first.

---

## 2. Theme implementation inventory (no rewrite needed)

| Piece | Location | Status |
|-------|----------|--------|
| Design tokens (light + dark) | `src/styles/tokens.css` | Complete semantic palette |
| Global styles + many dark overrides | `src/styles/global.css` | WIP largely tokenized; leftover hardcodes |
| Auth styles + dark overrides | `src/styles/auth.css` | Clay + EduLeb layers; WIP dark block at end |
| Admin styles | `src/styles/admin.css` | Dual layer: token base then hardcoded refresh |
| Theme helpers | `src/lib/theme.js` | OK; dark meta `#121542` (WIP) |
| FOUC init | `public/theme-init.js` | OK; aligned with `#121542` (WIP) |
| Toggle UI | `src/components/ThemeToggle.jsx` | OK; persists via `ln:theme` |
| CSS entry | `src/main.jsx` loads `tokens.css` + `global.css` | Admin/auth CSS loaded by their routes |

**Do not change architecture.** Prefer tokens / minimal dark overrides over new theme systems.

---

## 3. Existing WIP already completed (preserve)

Uncommitted files (do not reset/discard):

| File | WIP nature |
|------|------------|
| `src/styles/global.css` | Mass `#fff` / `#0b104a` / `#4a5355` → CSS vars; expanded `:root[data-theme="dark"]` block |
| `src/styles/auth.css` | Dark overrides for Google btn, messages, pills, inputs, dividers |
| `src/styles/admin.css` | Partial token swap + dark overrides for inputs/ghost/table/topbar |
| `src/lib/theme.js` | Dark theme-color `#121542` |
| `public/theme-init.js` | Same meta color alignment |

Earlier commits on main (already merged): `0bd4fb1`, `6dc2680` (auth dropdown / nav dark styles).

---

## 4. Issue register

Severity key:

- **Critical** — unreadable or invisible content in a theme
- **High** — wrong background / control surface that breaks readability or brand consistency
- **Medium** — inconsistent hover, borders, secondary surfaces
- **Low** — minor polish / maintenance debt

### 4.1 Critical

| ID | File | Selector / component | Current behaviour | Light expected | Dark expected | Minimal fix | Severity |
|----|------|----------------------|-------------------|----------------|--------------|-------------|----------|
| C1 | `src/styles/admin.css` (≈950+) | `.admin-stat`, `.stat-card`, `.admin-table th/td`, overlapping shell/topbar rules | Later “EduLeb refresh” redefines shell/stats/table with light hex (`#fff`, `#0b104a`, `#4a5355`, `#e8e6ef`). Dark patches exist for some, but cascade fights the earlier tokenized block; dark shell uses `#18152c` vs token `#121542`. | Token surfaces, dark navy text, subtle borders | Card `#191d4f` / muted surfaces, near-white text, visible borders | Prefer tokens in the refresh block (or remove conflicting overrides); align shell to `var(--color-background)`; keep dark overrides only where tokens are insufficient | Critical |

> Note: Charts/panels/empty/pills in the *first* admin block already use tokens and should be fine **if** not overridden. The refresh block is the main admin risk.

---

### 4.2 High

| ID | File | Selector / component | Current behaviour | Light expected | Dark expected | Minimal fix | Severity |
|----|------|----------------------|-------------------|----------------|--------------|-------------|----------|
| H1 | `src/styles/global.css` | `.header-menu`, `.theme-toggle` | Base `background: rgba(255,255,255,0.92)`. Dark overrides exist for both, but light glass remains the source of truth and can flash / fight specificity | Soft white control on light header | Translucent light-on-navy control | Base: `color-mix` / `var(--color-card)` with alpha; keep dark tweak only if needed | High |
| H2 | `src/styles/global.css` | `.sidebar-collapse`, `.auth-nav-link`, `.auth-side-link` | Similar white translucent bases; dark overrides present for most | Readable light chrome | Readable dark chrome | Tokenize backgrounds; avoid raw white rgba | High |
| H3 | `src/styles/auth.css` | `.auth-google-btn`, `.auth-divider` | Hardcoded light `#ffffff` / `#f8fafc` / `#dde2ee`. WIP dark overrides at file end | White Google button, grey divider | Dark navy button (`#1f2358`), muted divider | Prefer tokens in base; keep/narrow dark overrides | High |
| H4 | `src/styles/auth.css` | `.auth-message-error/success`, `.auth-pill-ok/warn` | Light-only hex in base; WIP dark overrides | Soft red/green/amber chips | Soft translucent status colours | Use `--clay-*` / semantic tokens so dark inherits | High |
| H5 | `src/components/analytics/ConsentBanner.jsx` + **missing CSS** | `.consent-banner`, `.consent-text`, `.consent-actions` | Component mounts from `App.jsx` but **no CSS rules exist** in any stylesheet. Banner inherits raw body text with no surface, border, or contrast treatment | Distinct light card/banner above content | Distinct dark card/banner with readable text & buttons | Add minimal token-based banner styles in `global.css` | High |
| H6 | `src/styles/global.css` | `.folder-group > summary` (FileTree) | No summary styles found. Native `<summary>` may keep browser default (often light/system) | Card-coloured expandable header, readable text | Same on dark card | Style `folder-group summary` with tokens + marker/caret | High |
| H7 | `src/styles/global.css` | `.chip` / Alert Radar filters | `.chip.is-active` is applied in `AlertRadar.jsx` but **no `.chip.is-active` rule** exists (only `:hover`) | Clear selected chip | Clear selected chip on dark | Add `.chip.is-active` using primary soft / primary | High |
| H8 | `src/App.jsx` | `AdminFallback` inline `color: "#78716c"` | Always stone grey on default page bg; weak on dark navy | Muted body text | Muted light text | `color: var(--color-muted-foreground)` (+ optional bg token) | High |

---

### 4.3 Medium

| ID | File | Selector / component | Current behaviour | Light expected | Dark expected | Minimal fix | Severity |
|----|------|----------------------|-------------------|----------------|--------------|-------------|----------|
| M1 | `src/styles/global.css` | `.modal-footer` | Base `border-top: 1px solid #eef0f6` (dark override sets border-color) | Subtle light border | Token border | `var(--color-border)` in base | Medium |
| M2 | `src/styles/global.css` | Hover colours `#525FE1` on `.sb-item:hover`, `.sidebar-collapse:hover`, `.auth-side-link:hover` | Hardcoded brand blue ignores `--ed-primary` dark shift to `#7b86ff` | Brand primary | Lighter primary | Use `var(--ed-primary)` | Medium |
| M3 | `src/styles/global.css` | `.qs-chip-count` `background: rgba(11,16,74,0.06)` | Near-invisible badge on dark chips | Soft dark tint | Soft light tint | Token muted / color-mix | Medium |
| M4 | `src/styles/global.css` | Hero glass: `.hero::before` light gradient still light-tinted in base; dark override exists | Soft white wash | Navy wash | Already patched in dark block; optionally tokenize base | Medium |
| M5 | `src/styles/admin.css` | Admin refresh vs token block | Duplicate selectors increase drift risk; dark shell `#18152c` ≠ `--color-background` | Consistent admin canvas | Consistent with site navy | Collapse to one token-driven layer | Medium |
| M6 | `src/pages/admin/AdminIngest.jsx` | Preview backdrop inline `background:'rgba(0,0,0,.45)'` | Always black scrim (OK) but panel relies on admin classes | Readable modal | Readable modal | Prefer shared `.admin-modal-backdrop` class using tokens if missing | Medium |
| M7 | `src/styles/global.css` | `.toast` uses `color: var(--color-background)` | In dark, ink↔bg swap can look odd; dark override hardcodes toast | High-contrast toast | High-contrast toast | Use `--color-on-primary` / fixed pair | Medium |
| M8 | `src/components/SocialChannels.jsx` | `.sb-social`, `.sb-social-link` | **No CSS found** for sidebar social links | Compact themed icon buttons | Same on dark sidebar glass | Add token-based icon button styles | Medium |
| M9 | Native `<select>` / `<option>` / autofill | Search filters, admin forms | Rely on `color-scheme` only; option menus are OS-styled; no `:-webkit-autofill` rules | Readable fields | Readable fields | Optional autofill override using tokens | Medium |
| M10 | `src/styles/auth.css` | Overlapping clay + EduLeb + dark override stacks | Multiple generations of rules; works via cascade but fragile | Token-driven | Token-driven | Prefer EduLeb token rules; drop redundant hex dark blocks where tokens suffice | Medium |

---

### 4.4 Low

| ID | File | Selector / component | Current behaviour | Light expected | Dark expected | Minimal fix | Severity |
|----|------|----------------------|-------------------|----------------|--------------|-------------|----------|
| L1 | `src/components/BackToTop.jsx`, `SoundToggle.jsx` | `.back-to-top`, `.sound-toggle` | Components exist but are **not mounted** and have **no CSS** | N/A until used | N/A | If remounted later, add token styles | Low |
| L2 | `src/components/AuthForm.jsx` | Google SVG brand fills | Intentional brand colours | Keep | Keep | None | Low |
| L3 | `src/styles/global.css` | `#fff` on primary button text / brand marks | Correct on-brand contrast | White on primary | White on primary | Keep | Low |
| L4 | PDF viewer iframe (`PdfViewer`) | Browser/PDF plugin chrome | Cannot theme third-party viewer | N/A | N/A | Theme chrome around iframe only (already partly done) | Low |
| L5 | Dark override hex duplication | Many `:root[data-theme="dark"]` rules repeat token values | Works; maintenance heavy | Prefer vars | Prefer vars | Gradually replace hex with tokens when touching rules | Low |

---

## 5. Route / component coverage matrix

| Area | Primary styles | Theme readiness after WIP | Residual issues |
|------|----------------|---------------------------|-----------------|
| Homepage / hero | `global.css` | Good | H1/H2 translucent controls; hero wash M4 |
| Header / breadcrumbs / search | `global.css` | Good with dark overrides | H1 |
| Sidebar | `global.css` | Good with dark overrides | H2; M8 social |
| Search + results + filters | `global.css` | Good | M9 native select |
| Year / subject cards | `global.css` | Good | — |
| Subject page + FileTree | `global.css` | Partial | **H6** folder summary |
| Questions / chips | `global.css` | Partial | **H7** active chip |
| PDF viewer chrome | `global.css` | Good | L4 iframe internals |
| Auth (sign-in/up/forgot) | `auth.css` | Mostly | **H3/H4** |
| Account / profile | `auth.css` | Mostly | H4 pills; tokens OK for card |
| Legal / sitemap / 404 | `global.css` | Good | — |
| Alert Radar / detail | `global.css` + layout inline (spacing only) | Partial | **H7**; notice OK |
| Consent banner | **none** | **Poor** | **H5** |
| Modals / toast | `global.css` | Good | M1, M7 |
| Footer | `global.css` | Good | — |
| Admin login | `admin.css` | Mixed | C1 cascade / H8 fallback |
| Admin dashboard / analytics / charts | `admin.css` + `adminUi.jsx` | Charts tokenized in first block | **C1** refresh overrides stats/table |
| Admin ingest preview | inline backdrop + `.admin-panel` | Mixed | M6 |
| Admin channels / tables | `admin.css` | Mixed | C1 |

Inline styles in pages are almost entirely **layout/spacing** (safe). Colour-bearing outliers: `App.jsx` AdminFallback (**H8**), AdminIngest backdrop (**M6**).

---

## 6. Third-party / browser-native notes

| Surface | Theme impact | Recommendation |
|---------|--------------|----------------|
| `color-scheme` on `<html>` | Helps scrollbars, form controls, native widgets | Keep (`applyTheme` already sets it) |
| `<select>` dropdown UI | OS-owned; limited CSS | Accept; ensure closed-state field uses tokens |
| PDF iframe / plugin | Unthemeable internals | Theme surrounding `.viewer*` only |
| Google “G” logo SVG | Brand-locked colours | Keep |
| Lucide icons | Inherit `currentColor` | Ensure parent text colour is theme-correct |

---

## 7. What is already in good shape (do not redo)

- `tokens.css` light/dark semantic variables
- Body / app shell / page main using `var(--color-background)` / foreground tokens (WIP)
- Most public cards, search fields, footer, legal, empty states (WIP token migration)
- Large dark override block at end of `global.css` (WIP)
- Auth clay variables remapped under dark in `tokens.css`
- Theme toggle persistence and FOUC script
- First half of `admin.css` (login, charts, panels, pills, empty) already token-based

---

## 8. Prioritized Phase 3 implementation plan

### Principles

- **No architecture change.** Keep `data-theme`, tokens, toggle, persistence.
- **No Firebase / backend / feature removal / redesign.**
- Preserve all five current modified files; edit them further in place.
- Prefer **base rules using CSS variables** over new piles of dark hex overrides.
- Where EduLeb refresh conflicts with tokenized admin rules, **token-convert the refresh**, don’t delete the first block blindly.

### Wave A — Critical / High readability (do first)

1. **Admin cascade (C1)** — In the EduLeb refresh section of `admin.css`, replace remaining `#fff` / `#0b104a` / `#4a5355` / `#e8e6ef` with tokens; set `.admin-shell` to `var(--color-background)` only; drop redundant dark hex where tokens already flip.
2. **Header / chrome glass (H1, H2)** — Tokenize translucent control backgrounds for menu, theme toggle, sidebar collapse, auth nav/side links.
3. **Auth Google + status surfaces (H3, H4)** — Tokenize Google button / divider / messages / pills in base; keep thin dark tweaks only if needed.
4. **Consent banner (H5)** — Add minimal `.consent-banner` styles using `--color-card`, `--color-border`, `--color-foreground`.
5. **Folder summary (H6)** — Style `folder-group summary` with tokens.
6. **Chip active (H7)** — Add `.chip.is-active`.
7. **AdminFallback (H8)** — Replace hardcoded `#78716c` with `var(--color-muted-foreground)`.

### Wave B — Consistency

8. Modal footer border (M1), hover primary vars (M2), qs-chip-count (M3).
9. Admin ingest modal class (M6), toast contrast (M7).
10. Sidebar social link styles (M8).
11. Optional autofill / select polish (M9).

### Wave C — Cleanup (optional, same PR if cheap)

12. Reduce duplicate dark hex that merely mirrors tokens (L5).
13. Leave BackToTop/SoundToggle alone unless remounted (L1).

### Out of scope for Phase 3

- Redesigning layouts or typography
- Theming PDF plugin chrome
- Rewriting theme provider / adding Tailwind dark: classes
- Committing / deploying (await explicit approval)

### Verification (Phase 5, after Phase 3)

Routes to test in **both** themes (desktop + mobile width): `/`, `/search`, `/years`, a subject page, `/questions`, `/alerts`, an alert detail, `/sign-in`, `/sign-up`, `/account`, `/privacy-policy`, `/sitemap`, `/admin/login`, `/admin/dashboard`, analytics + ingest if reachable. Confirm persistence across refresh and navigation. Run `npm run build` and `git diff --check`. Produce `DARK_LIGHT_MODE_FIX_REPORT.md` + `DARK_LIGHT_MODE_TEST_REPORT.md`.

---

## 9. Files expected to change in Phase 3 (estimate)

| File | Likely change |
|------|----------------|
| `src/styles/global.css` | H1/H2/H5/H6/H7/M1–M3/M7/M8 |
| `src/styles/auth.css` | H3/H4/M10 |
| `src/styles/admin.css` | C1/M5 |
| `src/App.jsx` | H8 only (colour token) |
| `src/pages/admin/AdminIngest.jsx` | Optional M6 class move |
| `tokens.css` / `theme.js` / `theme-init.js` | Prefer **no** change unless a missing token is required |

---

## 10. Audit limitations

- Static code audit only; **no browser visual pass** in Phase 2.
- Consent banner only appears when `VITE_REQUIRE_CONSENT=true`.
- Admin pages behind auth were assessed via CSS/JSX, not live UI.
- Severity of C1 assumes cascade overrides create light-on-dark leaks; visual QA will confirm.

---

*End of Phase 2 audit. Awaiting approval before Phase 3 implementation.*
