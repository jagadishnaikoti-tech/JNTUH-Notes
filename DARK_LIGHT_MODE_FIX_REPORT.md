# Dark / Light Mode Fix Report — JNTUH Notes

**Phase:** 3 (Implementation) + 5.1 (VQA-H1)  
**Date:** 2026-12-18  
**Reference:** `DARK_LIGHT_MODE_AUDIT.md`, `DARK_LIGHT_MODE_TEST_REPORT.md`  
**Status:** Implementation complete — Phase 5 visual QA found **VQA-H1**; Phase 5.1 corrected active chips in Dark Mode

---

## 1. Summary

Theme architecture was preserved (`data-theme`, `tokens.css`, toggle, `localStorage`, FOUC script). Fixes favour **tokenized base styles** over accumulating dark-only hex overrides. Existing WIP in the five modified theme files was extended in place (not discarded).

---

## 2. Issues fixed by ID

### Critical

| ID | Fix |
|----|-----|
| **C1** | Rewrote EduLeb admin refresh block in `admin.css` to use semantic tokens (`--color-*`, `--ed-*`, `--sidebar-*`). Removed conflicting light hex (`#fff`, `#0b104a`, `#4a5355`, `#e8e6ef`) and redundant dark-only shell/table/stat overrides. Shell/stats/tables/forms now follow the active theme. Deep-navy admin sidebar retained via sidebar tokens (intentional EduLeb layout). |

### High

| ID | Fix |
|----|-----|
| **H1** | Header menu + theme toggle backgrounds use `color-mix(... var(--color-card) ...)`. |
| **H2** | Sidebar collapse, close, auth nav/side links use card-token glass instead of raw white rgba; hovers use `var(--ed-primary)`. |
| **H3** | Google button + divider tokenized (`--color-card`, `--color-border*`, `--ed-muted`). |
| **H4** | Auth error/success messages, pills, strength bars use clay/semantic tokens (`--clay-error-*`, `--clay-success-*`, `--color-warning-*`, `--color-success`). |
| **H5** | Added `.consent-banner` / `.consent-text` / `.consent-actions` styles (token surfaces + mobile layout). |
| **H6** | Styled `folder-group > summary` (FileTree) with muted surface, hover, open border, caret rotation. |
| **H7** | Added `.chip.is-active` (primary fill) for Alert Radar filters. |
| **H8** | `AdminFallback` uses `var(--color-background)` + `var(--color-muted-foreground)`. |
| **VQA-H1** | Dark Mode active chips were indistinguishable: `:root[data-theme="dark"] .chip` (0,3,0) overrode `.chip.is-active` (0,2,0). Added matching-specificity dark rules for `.chip:hover`, `.chip.is-active`, and count badges using `var(--ed-primary)` + white text. Light Mode unchanged. No `!important`. |

### Medium / Low (addressed)

| ID | Fix |
|----|-----|
| **M1** | `.modal-footer` border → `var(--color-border)`. |
| **M2** | Sidebar/auth hover colours → `var(--ed-primary)` / `--ed-primary-soft`. |
| **M3** | `.qs-chip-count` → `var(--color-muted)`. |
| **M6** | Admin ingest preview uses `.admin-modal-backdrop` class (inline colour removed). |
| **M7** | Toast uses navy + white text (stable contrast both themes). |
| **M8** | Added `.sb-social` / `.sb-social-link` token styles. |
| **M9** | Filter `color-scheme: inherit`, `option` colours, `-webkit-autofill` inset fill with tokens. |
| **M10** | Reduced auth dark hex pile where tokens now cover Google/messages/pills. |
| **Visual QA follow-up** | Split the large grouped dark card selector in `global.css` into three smaller rules so card surfaces reliably resolve to `#191d4f` in dark mode. |

### Deferred / out of scope

| ID | Reason |
|----|--------|
| **L1** | BackToTop / SoundToggle still unmounted — no styles added. |
| **L2** | Google SVG brand colours kept intentionally. |
| **L4** | PDF iframe plugin chrome not themeable — viewer chrome already tokenized. |
| **L5** | Remaining dark override hex in `global.css` that mirrors tokens left for a later cleanup pass (behaviour OK). |
| **M4** | Hero wash already had dark override; not reworked further. |
| **M5** | Admin still has two CSS layers (token base + EduLeb layout refresh); refresh is now token-safe — full merge deferred. |

---

## 3. Files modified

| File | Change type |
|------|-------------|
| `src/styles/admin.css` | C1 + modal backdrop class; tokenized EduLeb refresh |
| `src/styles/global.css` | H1/H2/H5–H7 + M1–M3/M7–M9 chrome, chips, folder, consent, social, autofill; **VQA-H1** dark `.chip.is-active` / `:hover` specificity |
| `src/styles/auth.css` | H3/H4 + thinner dark polish |
| `src/App.jsx` | H8 AdminFallback colours |
| `src/pages/admin/AdminIngest.jsx` | M6 use CSS class for backdrop |
| `DARK_LIGHT_MODE_FIX_REPORT.md` | This report (new) |

**Unchanged (preserved as intended):**

- `public/theme-init.js` (WIP meta colour alignment kept)
- `src/lib/theme.js` (WIP meta colour alignment kept)
- `src/styles/tokens.css` (no new tokens required)

---

## 4. Theme-token changes

**No new tokens added** to `tokens.css`. Fixes reuse existing:

- `--color-background`, `--color-foreground`, `--color-card`, `--color-muted`, `--color-border`, `--color-border-strong`, `--color-surface`, `--color-muted-foreground`
- `--ed-primary`, `--ed-primary-soft`, `--ed-primary-dark`, `--ed-body`, `--ed-muted`, `--ed-ink`, `--ed-navy`, `--ed-line`, `--ed-soft`, `--ed-soft-2`
- `--sidebar-bg`, `--sidebar-bg-elev`, `--sidebar-fg`, `--sidebar-fg-muted`, `--sidebar-border`, `--sidebar-hover-bg`, `--sidebar-active-bg`, `--sidebar-active-fg`
- Clay aliases: `--clay-error*`, `--clay-success*`, `--clay-warning*`
- Shadows: `--shadow-sm`, `--shadow-md`, `--shadow-xl`

---

## 5. Build & diff check

| Check | Result |
|-------|--------|
| `npm run build` | **Passed** (exit 0) — rebuild after VQA-H1 (Phase 5.1) |
| `git diff --check` | **Passed** (exit 0) — no whitespace errors; only Windows CRLF/LF conversion warnings |

Relevant frontend theme/source changes only:

- `src/styles/admin.css`, `auth.css`, `global.css`
- `src/App.jsx`, `src/pages/admin/AdminIngest.jsx`
- Prior WIP kept: `public/theme-init.js`, `src/lib/theme.js`

---

## 6. Phase 5 / 5.1 visual QA

Phase 5 complete — see `DARK_LIGHT_MODE_TEST_REPORT.md`. One high issue remained:

### VQA-H1 — Active chips not distinguishable in Dark Mode (fixed in 5.1)

**Root cause:** `:root[data-theme="dark"] .chip` beat `.chip.is-active` on specificity, so active chips kept the idle dark surface (`#191d4f` / `#4a4f88` / `#f3f4ff`).

**Fix (in `src/styles/global.css` only):**

```css
:root[data-theme="dark"] .chip:hover { … var(--ed-primary) … }
:root[data-theme="dark"] .chip.is-active { … var(--ed-primary) … }
:root[data-theme="dark"] .chip:hover .qs-chip-count,
:root[data-theme="dark"] .chip.is-active .qs-chip-count { … }
```

**Computed styles after fix:**

| Theme | Idle | Active |
|-------|------|--------|
| Light | `rgb(255,255,255)` / navy text / light border | `rgb(82,95,225)` / white / primary border + shadow |
| Dark | `rgb(25,29,79)` / `#f3f4ff` / `#4a4f88` | `rgb(123,134,255)` (`--ed-primary`) / white / primary border + shadow |

**Screenshots:** `theme-test-screenshots/phase5/vqa-h1-chips-light.png`, `theme-test-screenshots/phase5/vqa-h1-chips-dark.png`

No commit / push / deploy in Phase 5.1.

---

## 7. Notes for reviewers

- Light Mode should remain visually close to pre-fix EduLeb look; colours now resolve through tokens rather than fixed white/navy hex.
- Admin left nav remains deep navy in **both** themes by design (sidebar tokens).
- Prefer visual QA before commit; no commit/push/deploy performed in this phase.
