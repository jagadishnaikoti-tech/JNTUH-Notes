# RESPONSIVE_UI_FIX_REPORT.md

## Date
2026-12-15

## Objective
Apply minimal, targeted responsive fixes for reported layout overlap/misalignment issues while preserving the approved desktop UI/design.

## Constraints followed
- No redesign / no color-palette overhaul / no typography system change
- No component replacement / no unnecessary dependency
- No Firebase/auth/API/backend logic changes
- Only responsive/layout fixes for affected components

## Files changed
- `src/styles/global.css`

## Fixes applied

### 1) Hero media/badge overlap & overflow (mobile/tablet)
**Problem (RUI-001/002):** absolute-positioned hero badge could overflow/collide because top badge kept desktop offsets on smaller screens.

**Changes:**
- `.hero-media-frame`: added `max-width: 100%;` (safety, no visual redesign)
- `@media (max-width: 1120px)`:
  - `.hero-media-img` changed `max-width: 620px` -> `max-width: 100%`
  - added `.hero-media-badge-top { top: 16px; right: 16px; left: auto; bottom: auto; }`
  - added `.counter-feature { margin-top: -16px; }` (reduces crowding while preserving desktop intent)
- `@media (max-width: 720px)`:
  - added `.hero-media-badge { left: 12px; bottom: 12px; padding: 14px 16px; min-width: 140px; }`
  - added `.hero-media-badge-top { top: 12px; right: 12px; left: auto; bottom: auto; min-width: 140px; }`
  - added `.hero-media-note { left: 12px; bottom: 12px; }`
  - set `.counter-feature { margin-top: 0; padding-top: 8px; }`

### 2) Inline hero search icon misalignment on mobile
**Problem (RUI-004):** icon was centered to full container (`top:50%`) but container becomes column at mobile.

**Change:**
- `@media (max-width: 720px)`: added `.hero-search-icon { top: 28px; transform: none; }` to align icon with the 56px input.

### 3) Very small mobile tightening (320/360px)
**Problem (RUI-005):** cramped counters/badges on very narrow screens.

**Change:**
- Added `@media (max-width: 360px)`:
  - `.counter-grid { grid-template-columns: 1fr; }`
  - `.hero-media-badge { min-width: 0; padding: 10px 12px; }`
  - `.hero-media-badge-value { font-size: 24px; }`

## Why this is minimal
- Only `global.css` touched for this responsive pass.
- No DOM/component structure changes.
- No desktop/base hero layout rules changed (desktop remains same except existing responsive behavior is now safer at breakpoints).
- No changes to colors/fonts/content/auth/backend.

## Files not changed (intentionally)
- No page JSX, no auth/firebase code, no vercel config, no admin logic.
- No dependency additions.