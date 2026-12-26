# MOBILE_HERO_IMAGE_SEARCH_FIX_REPORT.md

## Date
2026-12-16

## Scope
Mobile hero image restoration/repositioning + mobile search bar layout improvement. CSS-only, no JSX/auth/Firebase/routing/SEO/backend changes.

## Exact changes (`src/styles/global.css`, inside existing `@media (max-width: 720px)`)

### 1) Restored and repositioned hero image (mobile)
Replaced the previous mobile hide rule (`.hero-media { display:none; }`) with compact mobile styles:
- `.hero-media { display: flex; min-height: auto; justify-content: center; margin-top: 8px; }`
- `.hero-media-frame { width: min(100%, 340px); overflow: hidden; border-radius: 24px; }`
- `.hero-media-img { height: 210px; border-radius: 24px; border-width: 6px; }` (existing image asset/component unchanged)
- Badge/note kept inside image frame (frame `overflow:hidden`, inset positions):
  - `.hero-media-badge { left: 10px; bottom: 10px; padding: 10px 12px; min-width: 0; }`
  - `.hero-media-badge-top { top: 10px; right: 10px; left: auto; bottom: auto; min-width: 0; padding: 10px 12px; }`
  - `.hero-media-badge-value { font-size: 22px; }`
  - `.hero-media-badge-label { font-size: 12px; }`
  - `.hero-media-note { left: 10px; bottom: 10px; padding: 8px 10px; font-size: 12px; }`

### 2) Mobile search bar made horizontal (<=720px)
- `.hero-search { flex-direction: row; align-items: stretch; }` (was column)
- `.hero-search-input { height: 52px; width: auto; min-width: 0; flex: 1 1 0; padding: 0 12px 0 42px; font-size: 15px; }`
- `.hero-search-btn { width: auto; min-width: 88px; min-height: 52px; padding: 0 16px; font-size: 16px; flex: 0 0 auto; }`
- `.hero-search-icon { top: 50%; transform: translateY(-50%); left: 14px; }` (re-centered for row layout)

No search markup/handlers changed.

## Layout/order
DOM unchanged (no duplication). Mobile stacked order remains:
1. Header
2. Hero eyebrow/heading
3. Hero description
4. Hero search bar (now horizontal)
5. Browse Subjects / Explore Materials buttons
6. Course information (`.hero-meta`)
7. Hero image (`.hero-media`, now visible/compact below meta)
8. Counter section
9. Remaining sections

## Verification

### Real browser screenshots (Edge headless, local built preview)
- `qa-screenshots/heroimgsearch-320x640-home.png`
- `qa-screenshots/heroimgsearch-375x812-home.png`
- `qa-screenshots/heroimgsearch-430x932-home.png`
- `qa-screenshots/heroimgsearch-768x1024-home.png`
- `qa-screenshots/heroimgsearch-1366x768-home.png`

### DOM/CDP measurements (local built preview)
| Viewport | overflow | hero-media visible | img height | img width | image below meta | search direction | input width | button width | badge inside image |
|---|---:|---|---:|---:|---|---|---:|---:|---|
| 320x640 | 0 | yes | 210px | 288px | yes (903.8 > 857.8) | row | 198px | 88px | yes |
| 375x812 | 0 | yes | 210px | 340px | yes (869.2 > 823.2) | row | 253px | 88px | yes |
| 430x932 | 0 | yes | 210px | 340px | yes (859.3 > 813.3) | row | 308px | 88px | yes |
| 768x1024 | 0 | yes | 420px | 560px | n/a (tablet layout) | row | 573px | 130px | yes |
| 1366x768 | 0 | yes | 540px | 446.9px | n/a (desktop 2-col) | row | 414.1px | 130px | desktop original (badge may extend by design) |

## Confirmation
- Mobile image visible in correct position (below course info): **YES**
- Compact/balanced image (~210px): **YES**
- Floating badge stays inside image on mobile: **YES**
- Search input + button horizontal on mobile: **YES**
- No horizontal overflow: **YES** (measured 0)
- Search functionality unchanged (no markup/handler changes): **YES (code)**
- Desktop/tablet appearance preserved: **YES** (changes scoped to <=720px)
- Previous overflow fixes preserved: **YES**

## Build status
- `npm run build` — **PASS**
- Output: `✓ built in 25.19s` / `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

## Notes
- No commit/push.
- No unrelated files modified (`src/styles/global.css` only; report/screenshots created).