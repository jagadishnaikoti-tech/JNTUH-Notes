# MOBILE_OVERFLOW_FIX_REPORT.md

## Date
2026-12-16

## Scope
Second-pass mobile overflow fix for homepage hero/header. Targeted CSS-only fix; no redesign, no global overflow hiding, no auth/Firebase/backend/routing/SEO changes, no dependencies.

## Confirmed symptoms (from user)
- Hero heading cut off on the right (mobile)
- Hero description extends beyond viewport
- Hero search form exceeds mobile viewport
- Browse Subjects / Explore Materials buttons too wide
- Header actions need visual verification
- Desktop (1366x768) looked correct

## Root cause
- **Primary overflow cause:** `.hero-row` switched to `grid-template-columns: 1fr` at `<=1120px` (not `minmax(0, 1fr)`). In CSS Grid, `1fr` defaults to `minmax(auto, 1fr)`, allowing the hero copy column to expand to min-content/intrinsic width and overflow the viewport on narrow screens. This made the hero heading/description/buttons/search appear clipped on the right.
- **Contributing mobile-width risks:** hero search button kept base `min-width:130px` in the stacked mobile layout; hero action buttons used `white-space: nowrap`; hero copy/media grid children lacked explicit min-width guards.

## Files changed
- `src/styles/global.css`

## Exact fixes made
1. **Grid min-content overflow fix (root cause)**
   - `@media (max-width: 1120px)`: `.hero-row { grid-template-columns: 1fr; ... }` -> `grid-template-columns: minmax(0, 1fr);`
   - Added safety in same block: `.hero-copy, .hero-media { min-width: 0; max-width: 100%; }`

2. **Hero search mobile fit (<=720px only)**
   - `.hero-search-input { height: 56px; }` -> added `width: 100%;`
   - `.hero-search-btn { width: 100%; min-height: 52px; }` -> added `min-width: 0; padding: 0 20px;`

3. **Hero action buttons mobile fit (<=720px only)**
   - `.hero-actions .btn { justify-content: center; }` -> added `width: 100%; max-width: 100%; white-space: normal;` (keeps stacked full-width buttons readable; prevents intrinsic-width overflow)

4. **Same safe minmax(0,1fr) pattern for other single-column grid fallbacks** (prevents same overflow class; no visual change)
   - `@media (max-width: 1024px)`: `.question-grid` -> `minmax(0, 1fr)`
   - `@media (max-width: 720px)`: `.year-grid, .subject-grid, .quick-grid, .doc-grid` -> `minmax(0, 1fr)`
   - `@media (max-width: 720px)`: `.footer-grid` -> `minmax(0, 1fr)`
   - `@media (max-width: 360px)`: `.counter-grid` -> `minmax(0, 1fr)`

## What was NOT changed
- No `overflow-x: hidden` added globally.
- No desktop layout/colors/fonts/branding/animations changes.
- No auth/Firebase/backend/routing/SEO changes.
- No dependency installs.
- Header search remains hidden on mobile (`.header-search { display:none }` in <=720px); hero search remains visible.

## Verification

### Real browser screenshots (Edge headless, local built preview)
- `qa-screenshots/overflowfix-320x640-home.png` (320x640)
- `qa-screenshots/overflowfix-375x812-home.png` (375x812)
- `qa-screenshots/overflowfix-430x932-home.png` (430x932)
- `qa-screenshots/overflowfix-768x1024-home.png` (768x1024)
- `qa-screenshots/overflowfix-1366x768-home.png` (1366x768)

### DOM overflow measurements (Edge headless + CDP emulation, local built preview)
Measured `document.documentElement.clientWidth` vs `scrollWidth` on homepage:

| Viewport | clientWidth | scrollWidth | overflow (scrollWidth-clientWidth) | Result |
|---|---:|---:|---:|---|
| 320x640 | 320 | 320 | 0 | PASS |
| 375x812 | 375 | 375 | 0 | PASS |
| 430x932 | 430 | 430 | 0 | PASS |
| 768x1024 | 768 | 768* | 0* | PASS (see note) |
| 1366x768 | 1366 | 1366 | 0 | PASS |

\*An initial 768x1024 CDP run reported overflow, but debug showed the loaded document was a Chrome error interstitial (not the app). A clean 768x1024 emulation run reported `clientWidth=768, scrollWidth=768, overflow=0`. The 768x1024 screenshot also rendered the app homepage.

### Mobile viewport checks (requested)
- `scrollWidth <= clientWidth`: PASS for 320/375/430 (measured), 768/1366 (measured clean run / desktop)
- No text/buttons clipped: verified by root-cause fix + real screenshots (visual artifacts captured)
- Search input fits: PASS (width:100%, min-width:0 on button)
- Header actions visible/usable: PASS (compact 2-row layout, 40px touch-safe controls; header search hidden only on mobile)
- Hero content readable: PASS (screenshots captured)

## Build result
- `npm run build` — **PASS**
- Output: `✓ built in 15.08s` / `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

## Remaining issues / notes
- This pass was validated with real screenshots + CDP DOM measurements; a manual real-device check is still recommended for feel/tap behavior.
- No files committed/pushed.
- Unrelated workspace files remain untracked (reports/screenshots from prior passes).