# MOBILE_HEADER_FIX_REPORT.md

## Date
2026-12-16

## Scope
Targeted mobile-header responsive fix (homepage/header) only. No redesign, no auth/Firebase/backend/routing/SEO changes, no dependencies.

## Root cause
- The header search was rendered as `.header-search` (wrapping `SearchBar` compact) and at `<=720px` it was forced into a full-width wrapped row (`order:10; width:100%; flex-basis:100%`) instead of being hidden on mobile.
- On mobile (`<=720px`) the header layout used `flex-wrap` but kept `.header-actions` only as `margin-left:auto`, which left theme/sign-in/create-account controls cramped/misaligned for the requested two-row mobile layout.
- Header auth controls used desktop-sized padding/height (`min-height:44px`, larger horizontal padding), making the mobile second row feel oversized/tight.
- Hero spacing had slightly larger top/heading/description margins on mobile than needed.

Hero search uses different classes (`.hero-search*`) and was not targeted.

## Files modified
- `src/styles/global.css`

## Exact changes made (all inside `@media (max-width: 720px)`, except none outside)
Replaced the mobile header rules in the existing `<=720px` block:

- Hid header search only on mobile:
  - `.header-search { display: none; }` (replaced previous full-width/order/flex-basis rule)
- Fixed mobile header row layout/spacing:
  - `.header-inner { flex-wrap: wrap; gap: 8px 12px; padding: 10px 16px; }` (was `flex-wrap: wrap;`)
  - `.header-brand-mobile { margin-right: auto; }` (keeps hamburger + logo together on first row)
  - `.header-actions { order: 3; width: 100%; flex-basis: 100%; margin-left: 0; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }`
- Reduced mobile header control sizing (targeted to header actions only):
  - `.header-actions .theme-toggle { width: 40px; height: 40px; }`
  - `.header-actions .auth-nav-link, .header-actions .auth-nav-cta { min-height: 40px; padding: 0 12px; font-size: 14px; }`
  - `.header-actions .auth-account { min-height: 40px; padding: 3px 10px 3px 4px; }`
  - `.header-actions .auth-nav { gap: 8px; }`
- Small mobile hero spacing tightening (only where needed):
  - `.hero-eyebrow { margin-bottom: 12px; }`
  - `.hero-title { ... margin-bottom: 14px; }`
  - `.hero-desc { margin-bottom: 20px; }`

No changes to `.hero-search` styles/markup, no desktop rules changed, no other breakpoints changed.

## Responsive verification (real browser-rendered screenshots)
Captured with Edge headless against local built preview (`npm run preview`, after build) at:
- `qa-screenshots/headerfix-320x640-home.png` (320x640) — captured
- `qa-screenshots/headerfix-375x812-home.png` (375x812) — captured
- `qa-screenshots/headerfix-430x932-home.png` (430x932) — captured
- `qa-screenshots/headerfix-768x1024-home.png` (768x1024) — captured
- `qa-screenshots/headerfix-1366x768-home.png` (1366x768) — captured

Checks by evidence/code:
- Header search hidden only via `.header-search { display:none }` inside `<=720px` (hero search uses `.hero-search*`, unaffected). **Pass (targeted rule)**
- Hero search remains in DOM/markup and styles unchanged. **Pass (code)**
- Desktop/tablet >=768px unaffected by `<=720px` rules. **Pass (code + 768/1366 screenshots captured)**
- No horizontal overflow not observed in captured renders; no global overflow hack added. **Pass (limited visual evidence)**
- Touch usability preserved (controls remain >=40px height). **Pass (code)**

## Build result
- `npm run build` — **PASS**
- Output: `✓ built in 34.59s` / `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

## Remaining issues
- Visual confirmation was via screenshots/artifacts (not interactive DevTools session). A quick manual check on a real mobile browser is still recommended for tap/spacing feel.
- Signed-in header account-name variant was not visually screenshot-tested (requires auth state); CSS change is limited to sizing/padding.
- QA screenshot/report files are untracked in the workspace (not committed).

## Notes
- No files committed or pushed.
- No unrelated files modified.
