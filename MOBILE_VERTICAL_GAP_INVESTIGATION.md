# MOBILE_VERTICAL_GAP_INVESTIGATION.md

## Date
2026-12-16

## Scope
Homepage only. Investigated the vertical spacing between hero search/actions/meta and the "Browse By Year" section (mobile screenshots showing a large blank gap). **No files changed.**

## Method
- Code inspection: `src/pages/Home.jsx`, `src/styles/global.css`.
- Real browser DOM measurements (Edge headless + CDP emulation) on local built preview (`npm run preview`, `http://127.0.0.1:4179`) at 320x640, 375x812, 430x932, 768x1024.

## Root cause
The "large blank gap" is caused by the **decorative hero media block** (`.hero-media` / `.hero-media-frame` / `.hero-media-img`) being stacked below the hero copy on mobile/tablet-single-column layouts.

- The homepage hero is a 2-column grid on desktop: left = copy (`.hero-copy`), right = image (`.hero-media`).
- At `<=1120px`, `.hero-row` becomes a single column (`grid-template-columns: minmax(0, 1fr)`), so `.hero-media` stacks **below** `.hero-copy` (after hero meta).
- The image is still rendered (not hidden) and keeps a large fixed height (320px at <=720px, 420px at <=1120px). It is decorative (`aria-hidden="true"`, empty alt) but occupies layout space.
- This creates a large visual block between hero meta/actions and the next section (`.counter-feature`), which pushes the "Browse By Year" section further down.

This is a **layout defect on mobile** (stacked decorative desktop image creating excessive vertical space), not an intentional mobile spacing choice.

## Exact component / selectors involved
**JSX (`src/pages/Home.jsx`)**
- Hero wrapper/row: `<section className="hero ...">` -> `<div className="hero-row">`
- Left copy column: `<div className="hero-copy">` (contains search/actions/meta)
- Right media column (stacked below on mobile): `<div className="hero-media" aria-hidden="true">` (lines ~135-153)
  - `.hero-media-frame`
  - `img.hero-media-img` (`/images/hero-education.webp`)
  - `.hero-media-badge.hero-media-badge-top`
  - `.hero-media-note`
- Next section after hero: `<section className="counter-feature reveal">` (line ~157)

## Relevant CSS values
**Base (desktop)**
- `.hero-row { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,0.9fr); gap:24px; align-items:center; min-height:640px; padding:40px 0 30px; }`
- `.hero-copy { max-width:640px; padding:20px 0; }`
- `.hero-media { min-height:420px; display:flex; align-items:flex-end; justify-content:center; position:relative; }`
- `.hero-media-frame { width:min(100%,560px); max-width:100%; border-radius:30px; overflow:visible; }`
- `.hero-media-img { width:100%; height:540px; object-fit:cover; border-radius:220px 220px 24px 24px; border:10px solid rgba(255,255,255,0.8); ... }`
- `.counter-feature { margin-top:-40px; padding:0 0 10px; position:relative; z-index:2; }`

**<=1120px**
- `.hero-row { grid-template-columns:minmax(0,1fr); min-height:auto; padding-top:24px; }`
- `.hero-media { min-height:auto; justify-content:flex-start; }`
- `.hero-media-img { height:420px; max-width:100%; }`
- `.counter-feature { margin-top:-16px; }`

**<=720px**
- `.hero-row { padding:20px 0 10px; gap:18px; }`
- `.hero-media-img { height:320px; border-radius:120px 120px 16px 16px; }`
- `.counter-feature { margin-top:0; padding-top:8px; }`

## Viewport-specific measured findings (CDP, real render)
| Viewport | hero-row h | hero-copy h/bottom | meta bottom | gap meta->media | hero-media (image) h | gap media->counter | counter top |
|---|---:|---:|---:|---:|---:|---:|---:|
| 320x640 | 1129.8px | 761.8 / 894.8 | 874.8 | 38px | 320px | 34px | 1266.8 |
| 375x812 | 1099.2px | 731.2 / 864.2 | 844.2 | 38px | 320px | 34px | 1236.2 |
| 430x932 | 1089.3px | 721.3 / 854.3 | 834.3 | 38px | 320px | 34px | 1226.3 |
| 768x1024 | 1013.8px | 515.8 / 624.8 | 604.8 | 44px | 420px | 38px | 1106.8 |

Notes:
- The 38px/44px meta->media gap is expected (copy bottom padding 20px + row gap 18px/24px).
- The large block is the **320px/420px hero image** itself, not an empty margin/padding element.
- `counter-feature` has no negative margin on mobile (0 at <=720px) and small negative margin (-16px) at 768px/<=1120px.

## Recommended minimal fix (for approval)
**Option A (minimal, safest):** hide the decorative hero media on narrow stacked layouts.
- Add `@media (max-width: 1120px) { .hero-media { display: none; } }` (or <=720px if you want image visible on tablet).
- Pros: removes the 320-420px stacked block completely; decorative image already `aria-hidden` with empty alt.
- Cons: hero image not visible on mobile/tablet where hero is stacked.

**Option B (keep image, smaller):** reduce image height significantly on mobile (e.g. 180-220px) and/or reorder, but still takes space.

**Recommendation:** Option A at `<=720px` (mobile only) or `<=1120px` depending on desired tablet look. Mobile-only (`<=720px`) is the most conservative.

## Desktop impact
- **Option A at <=720px:** no desktop impact; no tablet (>720px) impact.
- **Option A at <=1120px:** affects tablet/smaller-laptop stacked layout (where image is already stacked below copy), not desktop >=1121px.
- Either option would not change desktop styling/colors/typography/animations.

## Status
Investigation only. No files edited. No commit/push.