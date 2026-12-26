# RESPONSIVE_UI_AUDIT_REPORT.md

## Date
2026-12-15

## Scope
Responsive/layout audit of the JNTUH Notes frontend (React/Vite) with focus on reported issues: image overlap with headings/titles, misalignment, overflow, and breakpoint breakage on mobile/maximized desktop.

## Method
- Code inspection of page components and styles (`src/pages/*`, `src/components/*`, `src/styles/global.css`, `src/styles/auth.css`, `src/styles/admin.css`).
- Build verification (`npm run build`).
- No live browser/device rendering session was executed in this environment (no interactive visual screenshot pass). Findings below are code-evidence based.

## Pages/components inspected
- Home (`src/pages/Home.jsx`, hero/counters/year cards/quick links/question sections/footer)
- Global layout: `Header.jsx`, `Sidebar.jsx`, `Footer.jsx`, `Breadcrumbs.jsx`, `SearchBar.jsx`, `AuthNav.jsx`
- Content pages: `YearSelect.jsx`, `YearSubjects.jsx`, `SubjectPage.jsx`, `SearchPage.jsx`, `QuestionsPage.jsx`, `LearnCode.jsx`, `SiteMap.jsx`, `PrivacyPolicy.jsx`, `TermsConditions.jsx`, `NotFound.jsx`
- Auth pages: `SignIn.jsx`, `SignUp.jsx`, `ForgotPassword.jsx`, `Account.jsx`, `AuthForm.jsx`
- Admin: `AdminLogin.jsx`, `AdminDashboard.jsx`, `AdminAnalytics.jsx`, `AdminPdfActivity.jsx`, `AdminChannels.jsx`, `AdminLayout.jsx`
- Shared UI: `PdfViewer.jsx`, `DocumentCard.jsx`, `QuestionCategoryCard.jsx`, `QuestionSetsSection.jsx`, modals/toasts/sidebar context

## Problems identified (code-evidence)

| ID | Area | Problem | Root cause | Severity |
|---|---|---|---|---|
| RUI-001 | Home hero (mobile/tablet) | Hero top badge can overflow/visually collide near image edge on smaller widths | `.hero-media-badge-top` absolutely positioned (`right:-10px; top:28px`) with no small-screen override; generic `.hero-media-badge` mobile override did not override top badge due to selector/order | High |
| RUI-002 | Home hero (mobile) | Hero bottom badge positioning rule not specific for top badge; badge can sit awkwardly/overlap image content | Same absolute-positioning issue as RUI-001 | High |
| RUI-003 | Home hero -> counters | Counters section can visually crowd/overlap hero area on smaller layouts | `.counter-feature { margin-top: -40px; }` preserved at all breakpoints | Medium |
| RUI-004 | Home inline search (mobile) | Search icon can misalign when hero search switches to column layout | `.hero-search-icon` absolute positioned at `top:50%` of container; on <=720px container becomes column (input + button) so 50% no longer matches input center | Medium |
| RUI-005 | Small mobile (<=360px) | Counter cards and badges can feel cramped/overflow-prone | 2-column counters remain at 420px; badge min-width remains 140-170px | Low |
| RUI-006 | Auth header dropdown (dark mode) | Profile dropdown showed light/white surfaces with poor text contrast in dark mode | Light-only `--ed-*` tokens used by dropdown without dark overrides (reported by user; fixed earlier in this session) | High (reported) |

## Notes
- The only `<img>` in page components is the Home hero image (`src/pages/Home.jsx`), which matches the reported “image overlaps headings/titles” symptom most directly.
- Global image baseline is already safe (`img { max-width:100%; display:block; }`).
- Hero container already has `overflow:hidden`, reducing background-shape overflow risk.
- Existing responsive breakpoints exist in `global.css` (1280/1120/1024/820/720/420) and were extended minimally (360).