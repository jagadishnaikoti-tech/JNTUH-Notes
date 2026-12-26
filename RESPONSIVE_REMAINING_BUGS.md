# RESPONSIVE_REMAINING_BUGS.md

## Date
2026-12-15 (second pass)

## Confirmed fixed (from first pass, carried forward)
- Home hero badge overflow/misalignment on small screens (responsive badge repositioning) — code fixed in `src/styles/global.css`.
- Hero/counter crowding from negative margin on small screens — code fixed.
- Hero search icon misalignment on stacked mobile layout — code fixed.
- Very-small-screen counter/badge tightening (<=360px) — code fixed.
- Dark-mode profile dropdown contrast (separate earlier fix) — code fixed in `src/styles/auth.css`.

## Confirmed issues remaining (evidence-based)
1. **Deployed site does not include latest local responsive/routing fixes**
   - Evidence: local workspace has uncommitted changes (`src/styles/global.css`, `src/styles/auth.css`, routing files) and deployed site previously returned Vercel 404 for `/signin`/`/signup`/`/forgot-password`/`/account`/`/admin*` (known from prior investigation).
   - Impact: users on production will not see the latest local fixes until deploy.
   - Fix needed: commit/push intended files and deploy.

## Not fully verified (cannot mark pass/fail)
The following were **not fully visually verified** with real browser emulation across all requested viewports/interactions:
- Sign Up / Forgot Password / Account signed-in state (all requested viewports)
- Admin login/dashboard/analytics/pdf-activity/channels (all requested viewports; auth-gated)
- Site Map / Terms pages (all requested viewports)
- Header/sidebar open/close interaction at 320/375/430
- PDF viewer controls/overflow on 320/375/430
- Tables/admin lists horizontal overflow on 320/375/430
- Modal/dialog sizing on small screens
- Any page at 430x932 and 1024x768 specifically via visual screenshot (not captured in this pass)

## Test-execution notes
- Initial subject/year screenshot URLs used wrong route format (`/year/1st-year/...` instead of `/year/1` and `/subject/:groupId/:folderId`); corrected screenshots were captured.
- Headless screenshot batches were partially interrupted by local preview-server timeouts in this environment.
- No new code changes were made in this pass; no rebuild required.

## Recommended next step
Run an interactive DevTools pass (or Playwright device-emulation pass) at 320/375/430/768/1024/1366/1920 for Home, Year, Subject, Search, Questions, Code, Sign-in/up/forgot, Account, and Admin pages; fix only any confirmed overflow/overlap found, then rebuild.
