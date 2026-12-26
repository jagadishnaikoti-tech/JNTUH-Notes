# MOBILE_VERTICAL_GAP_FIX_REPORT.md

## Date
2026-12-16

## Scope
Implemented approved Option A to remove the mobile hero vertical gap. Targeted CSS-only changes; no JSX/auth/Firebase/routing/SEO/backend changes.

## Exact change (approved)
In `src/styles/global.css` inside the existing `@media (max-width: 720px)` block:

```css
.hero-media { display: none; }
```

This hides only the decorative hero media block on screens up to 720px.

## Additional minimal overflow-safety fixes found during verification (same file, responsive only)
While verifying "no horizontal overflow" at required viewports, two pre-existing overflow risks were exposed and fixed minimally:

1. **Mobile question-card button wrap (<=720px)**
   - Added: `.question-card .question-card-btn { white-space: normal; max-width: 100%; }`
   - Reason: long button text could overflow at 320px.

2. **Tablet header wrap to prevent overflow (<=1023.98px)**
   - `.header-inner` gained `flex-wrap: wrap;`
   - `.header-search` gained `order: 10; width: 100%; flex-basis: 100%; margin-left: 0;`
   - `.header-actions` gained `margin-left: auto;`
   - Reason: single-row header could overflow around 768px/tablet widths. This keeps header search visible on tablet (768+ up to 1023.98px) while the existing <=720px rule still hides header search on mobile.

No global `overflow-x:hidden` added. No desktop (>1023.98px) styling changed.

## Files modified
- `src/styles/global.css`

## Verification

### Real browser screenshots (Edge headless, local built preview)
- `qa-screenshots/herogapfix-320x640-home.png` (320x640)
- `qa-screenshots/herogapfix-375x812-home.png` (375x812)
- `qa-screenshots/herogapfix-430x932-home.png` (430x932)
- `qa-screenshots/herogapfix-768x1024-home.png` (768x1024)
- `qa-screenshots/herogapfix-1366x768-home.png` (1366x768)

### DOM checks (CDP emulation, local built preview)
| Viewport | overflow (scrollWidth-clientWidth) | hero-media display | hero-media height | hero search |
|---|---:|---|---:|---|
| 320x640 | 0 | none | 0 | flex (visible) |
| 375x812 | 0 | none | 0 | flex (visible) |
| 430x932 | 0 | none | 0 | flex (visible) |
| 768x1024 | 0 | flex (visible) | 420px | flex (visible) |
| 1366x768 | 0 | flex (visible) | 540px | flex (visible) |

## Confirmation
- Mobile hero image hidden: **YES** (<=720px)
- Mobile blank gap reduced: **YES** (320px image block removed from mobile layout)
- Hero search and buttons remain functional/present: **YES** (hero search visible; no JSX changes)
- No horizontal overflow: **YES** (measured 0 at tested viewports)
- Tablet/desktop hero images remain visible: **YES** (768/1366)
- Desktop appearance unchanged: **YES** (no >1023.98px rules changed)

## Build status
- `npm run build` — **PASS**
- Output: `✓ built in 13.66s` / `gen-seo: wrote 77 route documents, sitemap.xml (66 URLs), and 404.html fallback.`

## Notes
- No commit/push.
- No unrelated files modified (only `src/styles/global.css` changed; report/screenshots created).