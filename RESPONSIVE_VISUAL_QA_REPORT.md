# RESPONSIVE_VISUAL_QA_REPORT.md

## Date
2026-12-15 (second pass)

## Objective
Perform real visual/browser-rendered QA for the reported responsive layout issues and verify the first-pass fixes.

## Environment / method (actual)
- **Real browser rendering (screenshots):** Microsoft Edge headless (`msedge.exe --headless=new`) against local Vite preview of the built site (`npm run preview`, `http://127.0.0.1:4175`) at specified viewport sizes. Screenshots saved to `qa-screenshots/`.
- **Real browser DOM measurements:** OpenCode browser tool (`browser.navigate` + `browser.evaluate`) against deployed site `https://jntuh-notes.vercel.app/` to measure `scrollWidth/clientWidth` overflow and hero element bounding boxes.
- **Build check:** `npm run build` passed earlier in this session after first-pass fixes (no new code changes in this second pass).
- **Limitation:** The browser toolset exposed no viewport-emulation/resize control, and headless preview captures were partially interrupted by preview-server timeouts in this environment. Therefore this is **partial visual QA**, not complete device-emulation coverage.

## Actual rendered screenshot evidence (`qa-screenshots/`)
| File | Viewport | Page/route | Result (visual render captured) |
|---|---:|---|---|
| `320x640-home.png` | 320x640 | `/` | Captured (real render). No code-level overlap detected by first-pass fix; visual confirmation limited to screenshot artifact. |
| `375x812-home.png` | 375x812 | `/` | Captured (real render). |
| `768x1024-home.png` | 768x1024 | `/` | Captured (real render). |
| `1366x768-home.png` | 1366x768 | `/` | Captured (real render). |
| `1920x1080-home.png` | 1920x1080 | `/` | Captured (real render). |
| `320x640-year1.png` | 320x640 | `/year/1` | Captured (real render). |
| `375x812-year1.png` | 375x812 | `/year/1` | Captured (real render). |
| `320x640-subject.png` | 320x640 | `/subject/1-1/1LHPX3Zo-lAi-YL5wf2IA4KSMGIQe8AJq` | Captured (real render). |
| `375x812-subject.png` | 375x812 | `/subject/1-1/1LHPX3Zo-lAi-YL5wf2IA4KSMGIQe8AJq` | Captured (real render). |
| `375x812-years.png` | 375x812 | `/years` | Captured (real render). |
| `375x812-search.png` | 375x812 | `/search?q=maths` | Captured (real render). |
| `375x812-questions.png` | 375x812 | `/questions/guaranteed` | Captured (real render). |
| `320x640-code.png` | 320x640 | `/code` | Captured (real render). |
| `320x640-signin.png` | 320x640 | `/signin` | Captured (real render). |

## Real DOM measurements (deployed, browser-evaluated)
Viewport observed by browser tool: **985x700** (desktop-ish window).

| Page (deployed) | clientWidth | scrollWidth | Horizontal overflow |
|---|---:|---:|---:|
| `/` | 985 | 985 | 0px |
| `/years` | 985 | 985 | 0px |
| `/year/1st-year` | 985 | 985 | 0px |
| `/search?q=maths` | 985 | 985 | 0px |
| `/questions/guaranteed` | 985 | 985 | 0px |
| `/code` | 985 | 985 | 0px |
| `/privacy-policy` | 985 | 985 | 0px |

Home hero bounding boxes (deployed, 985px): title bottom 290px, hero image top 675px (no overlap), no horizontal overflow.

## Pages checked (by method)
- **Rendered screenshots (local build):** Home, Years, Year page, Subject page, Search, Questions, Code, Sign-in.
- **DOM overflow/structure checks (deployed browser):** Home, Years, Year page, Search, Questions, Code, Privacy Policy.
- **Not fully visually verified in this pass:** Sign Up, Forgot Password, Account (signed-in state), Admin dashboard/analytics/PDF activity/channels (auth-gated), Site Map/Terms, modal interactions, PDF viewer interactions at all requested viewports.

## Fixes made in this second pass
- No new CSS/JS fixes applied (no additional confirmed responsive defect isolated beyond first-pass fixes).

## Status
- Real browser-rendered evidence: **captured (partial)**
- Full requested viewport matrix across all pages: **NOT fully verified**
- No claim of complete responsive verification.
