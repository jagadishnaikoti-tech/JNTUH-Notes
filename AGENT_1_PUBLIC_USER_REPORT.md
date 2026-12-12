# AGENT 1 — Public Website / User QA Report

**Project:** JNTUH Notes (React + Vite SPA)
**Repository:** `C:\Users\vijay\Downloads\New folder`
**Report date:** 12 December 2026
**Build under test:** commit `3ef93d7` — “Refresh homepage design and styling”
**Target:** `http://localhost:5173/` (Vite dev server)
**Test type:** Public, unauthenticated user QA — testing only
**Raw evidence:** `test-results/agent1-notes.txt`

> **Constraint compliance:** No source files, data files, or configuration were modified. This report and the permitted raw evidence log (`test-results/agent1-notes.txt`) are the only files written for this task. No credentials or secrets were used, and no secret values are reproduced here.

---

## 1. Executive summary

The public site is broadly functional. All tested public routes rendered, search and filtering worked, internal subject links resolved, the PDF preview modal worked, and no console errors or failed network requests were recorded on the tested routes.

**No Critical runtime blocker was found.** The highest-risk issue is legal/compliance rather than runtime: the published Privacy Policy says the site has no accounts, no analytics, and only one local-storage key, while the application actually has Firebase accounts, GA4, and several tracking/storage keys.

A total of **17 findings** are recorded:

| Severity | Count |
| --- | ---: |
| Critical | 0 |
| High | 1 |
| Medium | 6 |
| Low | 6 |
| Informational | 4 |

The most important non-legal defects are:

1. Auth pages render the SEO title **“Page Not Found”** and a **“Page not found”** breadcrumb.
2. The header overflows horizontally between roughly **721 px and 860 px**.
3. Subject pages and guaranteed-question pages overflow horizontally on small phones, clipping content.
4. The off-canvas mobile sidebar remains keyboard-focusable while closed, does not close on **Escape**, and does not manage focus.

### What passed

- Home, year selection, all four year pages, valid subject pages, code page, search, site map, privacy, terms, and the 404 page render.
- Search works for normal queries, filters, empty state, XSS-shaped input, long input, and keyboard shortcuts.
- All 54 unique internal subject links found on key pages validate against `resources.json`.
- All tested `target="_blank"` links include `noopener`/`noreferrer`.
- `/account` redirects unauthenticated visitors to `/signin?next=%2Faccount`; the `safeNext` guard rejects protocol-relative and backslash redirects.
- Auth form validation works for empty/invalid input.
- Theme toggle and persistence work (`ln:theme`).
- No console errors, failed requests, or 4xx responses were observed on the tested SPA routes.

---

## 2. Environment and method

| Item | Detail |
| --- | --- |
| OS | Windows (win32) |
| Node | v24.16.0 |
| Browser | Google Chrome, headless via CDP (`--headless=new`) |
| Dev server | Vite, listening on `[::1]:5173` (PID 20640 at test time) |
| Working host | `http://localhost:5173` and `http://[::1]:5173` |
| Non-working host | `http://127.0.0.1:5173` — connection failed because the server binds IPv6 loopback only |
| Viewports | 320, 375, 720, 721, 762, 768, 820, 900, 1023, 1024, 1280 px |
| Routes exercised | 32 route permutations |
| Search queries | 13 |
| Site map | 106 index entries, 7 sections, 7 TOC hash targets |
| Internal subject links validated | 54 unique |

**Method:** headless Chrome was driven through the Chrome DevTools Protocol from inline Node scripts. For each route the audit captured document title, canonical, robots, H1, main landmark presence, body text, console errors, failed requests, HTTP 4xx/5xx responses, document `scrollWidth` versus `clientWidth`, and elements extending past the viewport. Interactions were replayed for search, filters, the site map, question filters, the PDF modal, theme persistence, the mobile drawer, and auth validation. Fresh temporary Chrome profiles were used per batch; no screenshots were written to disk.

**Limitations:** the browser-preview tool was disconnected, so this was not a pixel-level visual review. Production-only behaviour (real HTTP status codes, prerendered HTML, `sitemap.xml`, CDN rewrites) could not be verified from the dev server. See §7.

---

## 3. Findings summary

| ID | Severity | Area | Status | Summary |
| --- | --- | --- | --- | --- |
| AG1-001 | **High** | Legal / privacy | FAIL (confirmed) | Privacy Policy says no accounts, no analytics, one storage key; app has Firebase accounts, GA4, and multiple tracking keys. |
| AG1-002 | Medium | SEO / auth | FAIL (confirmed) | `/signin`, `/signup`, `/forgot-password`, and the `/account` redirect show title “Page Not Found” and breadcrumb “Page not found”. |
| AG1-003 | Medium | Responsive header | FAIL (confirmed) | Header overflows horizontally from 721 px to roughly 860 px. |
| AG1-004 | Medium | Responsive subject page | FAIL (confirmed) | Long Google Drive URLs cause subject-page overflow at 320–375 px. |
| AG1-005 | Medium | Responsive question page | FAIL (confirmed) | Guaranteed-question rows overflow to 460 px on 320–375 px screens. |
| AG1-006 | Medium | Responsive home | FAIL (confirmed) | Homepage overflows at 320 px by 54 px and at 375 px by 2 px. |
| AG1-007 | Low | Responsive site map | FAIL (confirmed geometry; clipping suspected) | Site-map rows extend to 449 px and are clipped by `body { overflow-x: hidden }` on small phones. |
| AG1-008 | Medium | Accessibility / drawer | FAIL (confirmed) | Closed mobile drawer stays focusable; Escape does not close it; focus is not moved or trapped. |
| AG1-009 | Low | Routing | FAIL (confirmed) | `/year/1st-year` renders “Page not found”; only numeric `/year/1`…`/year/4` work. |
| AG1-010 | Low | Routing / content | FAIL (confirmed) | Five plausible question-category URLs render the 404 page; only `guaranteed` and `short` exist. |
| AG1-011 | Low | Search relevance | FAIL (confirmed) | Searching “C++” returns 463 results and puts “PROJECTS” first; the `+` is discarded during normalisation. |
| AG1-012 | Low | Modal accessibility | FAIL (confirmed) | PDF preview has no focus trap and does not return focus to the opener. |
| AG1-013 | Low | Admin head | FAIL (confirmed) | `/admin/login` keeps the homepage document title and has no `<main>` landmark. |
| AG1-014 | Informational | 404 / HTTP | OBSERVATION | All SPA routes return HTTP 200 in dev, including not-found routes. |
| AG1-015 | Informational | Theme | OBSERVATION | Code comment says dark is the default; actual default is light. Behaviour is correct. |
| AG1-016 | Informational | Copy | OBSERVATION | Short-questions notice has awkward casing/punctuation and only one published set. |
| AG1-017 | Informational | Footer consistency | OBSERVATION | “Follow us / WhatsApp” appears on some pages but not others. |

---

## 4. Detailed findings

### AG1-001 — Privacy Policy contradicts actual data practices

- **Severity:** High
- **Status:** FAIL (confirmed)
- **Route:** `/privacy-policy`
- **Affected source:** `src/pages/PrivacyPolicy.jsx`, `src/App.jsx`, `index.html`, `src/lib/analytics.js`, `src/lib/theme.js`, `src/components/SidebarContext.jsx`

**Evidence**

The policy makes statements that are no longer true:

- “does not operate user accounts” and “no sign-in” — `PrivacyPolicy.jsx` lines 28–33.
- “does not ask for, and does not store, personal information such as your name, email address” — lines 39–41.
- “The only information this website stores is a single display preference” — lines 54–57.
- “does not set cookies … one interface preference” and only `ln:sidebar-collapsed` — lines 64–71.
- “no cookies, no analytics and no third-party scripts” — file header comment, lines 8–12.
- “Because it stores no personal data and has no accounts or backend” — lines 130–133.
- The owner-review note still asks whether analytics “will be added” — lines 178–180.

Actual application behaviour:

- `/signin`, `/signup`, `/forgot-password`, and `/account` exist in `src/App.jsx` (lines 104–112).
- Sign-up calls Firebase `createUserWithEmailAndPassword`, sets a display name, and creates a Firestore profile through `ensureUserProfile` — `src/lib/userAuth.js` lines 115–146.
- GA4 is loaded unconditionally in `index.html` with measurement ID `G-VQGHZND2J7` (lines 4–38).
- `analytics.js` records `page_view` and `pdf_click` events to Firestore and GA4, and uses local/session storage keys `ln:analytics-consent`, `ln:visitor-id`, `ln:session` — lines 6–8, 27–29, 202–215, and 223–253.
- The theme preference uses `ln:theme` (`src/lib/theme.js` line 13); the sidebar preference uses `ln:sidebar-collapsed` (`SidebarContext.jsx` line 12).
- Analytics is allowed when `VITE_REQUIRE_CONSENT` is not `"true"`; the policy does not describe any consent mechanism or analytics at all.

**Reproduction**

1. Open `/privacy-policy` and read “Information we collect”, “Cookies and local storage”, “Third-party services”, and “Security”.
2. Open `/signup` and `/signin`; the account UI exists and collects name, email, and password.
3. Inspect `index.html` and `src/lib/analytics.js`; GA4 and first-party event tracking are present.

**Expected:** The policy should accurately disclose accounts, Firebase Authentication/Firestore, GA4, first-party analytics, all storage keys, retention, consent, and user rights.

**Actual:** The policy repeatedly states the opposite. This is a misleading public legal statement and a consent/compliance risk.

**Recommendation**

- Rewrite the policy from the real data map: account data (name, email, Firebase UID), Firebase Auth/Firestore, Google Analytics 4, first-party `page_view`/`pdf_click` events, and all storage keys (`ln:theme`, `ln:sidebar-collapsed`, `ln:analytics-consent`, `ln:visitor-id`, `ln:session`).
- Document retention, legal basis/consent, data location, and how users can request deletion.
- Remove the stale “for the site owner to confirm” note once confirmed.
- If analytics consent is legally required, make the consent UI and `VITE_REQUIRE_CONSENT` behaviour explicit in the policy.
- Have the final wording reviewed for the applicable jurisdiction before publication.

---

### AG1-002 — Auth pages expose “Page Not Found” in title and breadcrumb

- **Severity:** Medium
- **Status:** FAIL (confirmed)
- **Routes:** `/signin`, `/signup`, `/forgot-password`, `/account` (redirect target)
- **Affected source:** `src/lib/meta.js` (`describeRoute`), `src/lib/seo.js`

**Evidence**

At 1280 px:

| Route | Document title | Breadcrumb | H1 |
| --- | --- | --- | --- |
| `/signin` | `Page Not Found \| JNTUH Notes` | `Home` / `Page not found` | `Sign in` |
| `/signup` | `Page Not Found \| JNTUH Notes` | `Home` / `Page not found` | `Create your account` |
| `/forgot-password` | `Page Not Found \| JNTUH Notes` | `Home` / `Page not found` | `Reset your password` |
| `/account` → `/signin?next=%2Faccount` | `Page Not Found \| JNTUH Notes` | `Home` / `Page not found` | `Sign in` |

The canonical URL is correct for each path and robots is `noindex, follow`. The visible page content is correct; only the generated head and crumbs are wrong.

**Cause**

`describeRoute()` in `src/lib/meta.js` has explicit cases only for `/`, `/years`, `/code`, `/search`, `/sitemaps`, `/privacy-policy`, `/terms-and-conditions`, `/questions/:category`, `/year/:id`, and `/subject/:group/:folder`. It has no case for `/signin`, `/signup`, `/forgot-password`, or `/account`, so they fall through to `{ kind: "notfound" }` and receive the generic not-found title, description, Open Graph data, and breadcrumb.

**Reproduction**

1. Navigate directly to `/signin`, `/signup`, or `/forgot-password`.
2. Check `document.title` and the desktop breadcrumb.

**Expected:** “Sign in | JNTUH Notes”, “Create account | JNTUH Notes”, “Reset password | JNTUH Notes”, with sensible breadcrumbs and no “Page not found”.

**Actual:** “Page Not Found | JNTUH Notes” and “Page not found” on all three; the `/account` redirect inherits the same head.

**Impact:** Browser tabs, bookmarks, social previews, and any analytics that read `document.title` see a false 404. Because these pages are `noindex`, search-engine impact is limited, but the user-facing metadata is still wrong.

**Recommendation**

- Add explicit descriptors for `/signin`, `/signup`, `/forgot-password`, and `/account` in `describeRoute()`.
- Add matching crumb builders in `buildCrumbs()`.
- Keep `robots: noindex, follow` for auth/account pages.
- Ensure `/account` uses the account title even when the protected route redirects, or let the redirect target own the head.
- Re-run the prerender/SEO generator so generated HTML matches.

---

### AG1-003 — Header overflows horizontally between 721 px and roughly 860 px

- **Severity:** Medium
- **Status:** FAIL (confirmed)
- **Routes:** all routes using the main layout
- **Affected source:** `src/styles/global.css` lines 244, 791–804, 876–896, 915

**Evidence**

| Viewport | clientWidth | scrollWidth | Offending elements (right edge) |
| --- | ---: | ---: | --- |
| 721 | 721 | 836 | `.header-actions` 836, `.auth-nav-header` 836, `.auth-nav-cta` 836 |
| 762 | 762 | 836 | same |
| 768 | 753 | 838 | same |
| 820 | 805 | 836 | same |
| 900 | 885 | 885 | no overflow |
| 720 | 720 | 720 | no overflow — header wraps at this breakpoint |

The header only enables `flex-wrap` at `max-width: 720px` (`.header-inner`, line 914). Between 721 px and roughly 860 px the search field, actions, and auth CTA cannot fit, and `.header-actions` has `flex-shrink: 0`.

**Reproduction**

1. Open any public route.
2. Set the viewport to 721, 762, 768, or 820 px.
3. Compare `document.documentElement.scrollWidth` with `clientWidth`; observe the horizontal scrollbar and the CTA extending past the right edge.

**Expected:** The header fits the viewport at every width, or wraps before it overflows.

**Actual:** The page becomes horizontally scrollable; the auth CTA is partly off-screen.

**Recommendation**

- Move the header wrap breakpoint to cover the 721–900 px range (for example `max-width: 900px`), or
- Allow `.header-actions` and `.auth-nav-header` to shrink, reduce gaps, hide the “Sign in” label earlier, or move search to a second row between 721 and 860 px.
- Add `min-width: 0` to flexible header children.
- Re-test at 721, 768, 820, 860, and 900 px.

---

### AG1-004 — Subject pages overflow on small phones because of long Drive URLs

- **Severity:** Medium
- **Status:** FAIL (confirmed)
- **Routes:** `/subject/year1/<PPS folder>`, `/subject/year2/<COSM folder>`
- **Affected source:** `src/pages/SubjectPage.jsx`, `src/styles/global.css` (`.meta-line`, `.hero-actions`)

**Evidence**

- `/subject/year1/1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY` at 375 px: `scrollWidth 556` vs `clientWidth 375`; the `.meta-line` paragraph and its Drive anchor are 507 px wide (right edge 556).
- `/subject/year2/1qovgGl6Bja24HNj4oU5-UbgX8ZTkCYBT` at 320 px: `scrollWidth 457`; `.meta-line` and the Drive anchor end at 457; `.hero-actions` and its primary button end at 335.

The folder URL is long and unbreakable. `.meta-line` has no `overflow-wrap`, and the hero action row does not shrink enough at 320 px.

**Reproduction**

1. Open either subject URL above.
2. Set the viewport to 375 px or 320 px.
3. Try to scroll horizontally; the document is wider than the screen.

**Expected:** Long source URLs wrap, truncate, or move into a copyable block without widening the page.

**Actual:** The page is horizontally scrollable and content is clipped/offscreen.

**Recommendation**

- Add `overflow-wrap: anywhere` and `max-width: 100%` to `.meta-line`, or render the folder URL as a truncated label with the full URL in a `title`/copy control.
- Allow `.hero-actions` to wrap and its buttons to shrink at small widths.
- Add a regression viewport test at 320 and 375 px for every subject page.

---

### AG1-005 — Guaranteed-question rows overflow to 460 px on small phones

- **Severity:** Medium
- **Status:** FAIL (confirmed)
- **Route:** `/questions/guaranteed`
- **Affected source:** `src/pages/QuestionsPage.jsx`, `src/styles/global.css` (`.qs-list`, `.qs-item`, `.qs-item-body`, `.qs-item-actions`), `src/styles/global.css.original` (missing rules)

**Evidence**

- At 320 px: `scrollWidth 460`, `.qs-item` right edge 460, `.qs-ext` and `.qs-item-body` right edge 435, callout CTA right edge 347.
- At 375 px: `scrollWidth 460`, same `.qs-item` row width; `.qs-item-meta` also ends at 435.
- `/questions/short` does not overflow because it currently has only one set.

Computed-style check at 375 px confirmed:

- `.qs-item-body` has `min-width: auto`, `flex: 0 1 auto`.
- `.qs-item-title` has `overflow-wrap: normal`.
- `.qs-ext` computes to `display: block` rather than the badge style.

The current `src/styles/global.css` rewrite no longer defines `.qs-ext`, `.qs-item-body`, or `.qs-item-title` layout rules that still exist in `src/styles/global.css.original` (for example `.qs-ext` display/grid sizing, `.qs-item-body { flex: 1 1 260px; min-width: 0 }`, and `overflow-wrap: anywhere` on the title). This is the likely regression source.

**Reproduction**

1. Open `/questions/guaranteed`.
2. Set the viewport to 320 or 375 px.
3. Compare `document.documentElement.scrollWidth` (460) with the viewport (320/375).

**Expected:** Question rows shrink to the available width, wrap titles, and keep actions inside the card.

**Actual:** The page is 460 px wide on a 320/375 px screen; cards and metadata are clipped.

**Recommendation**

- Restore or re-add `.qs-ext`, `.qs-item-body`, and `.qs-item-title` rules (including `min-width: 0` and `overflow-wrap: anywhere`).
- Add `min-width: 0` to `.qs-list`/`.qs-item` and allow `.qs-item-actions` to wrap.
- Ensure the action buttons do not force the row's min-content width.
- Re-test both question categories at 320, 375, and 820 px.

---

### AG1-006 — Homepage overflows at 320 px and 375 px

- **Severity:** Medium
- **Status:** FAIL (confirmed)
- **Route:** `/`
- **Affected source:** `src/pages/Home.jsx`, `src/styles/global.css` (`.question-grid`, `.question-card`, `.btn`)

**Evidence**

- At 375 px: `scrollWidth 377` vs `clientWidth 375`; `.question-card` right edge 377, card width 361.
- At 320 px: `scrollWidth 374` vs `clientWidth 320`; `.question-card` right edge 374, title and description right edge 341; decorative `.hero-bg-shape` extends to 304.
- At 720 px and above there is no homepage overflow.

The `.question-grid` collapses to one column at 820 px, but the card's min-content width is larger than the available content box. `.btn` has `white-space: nowrap` (line 290) and the card has 32 px padding, so the CTA plus padding can force the card wider than the viewport. Body `overflow-x: hidden` hides the evidence and clips content.

**Reproduction**

1. Open `/`.
2. Set the viewport to 320 px and then 375 px.
3. Observe horizontal overflow; the right side of the question card is clipped.

**Expected:** The card fits the content width and text/CTA wrap without widening the document.

**Actual:** The page is 54 px too wide at 320 px and 2 px too wide at 375 px.

**Recommendation**

- Add `min-width: 0` to grid items and `.question-card`.
- Allow the question-card CTA to wrap (`white-space: normal`) or reduce horizontal padding below 360 px.
- Keep `grid-template-columns: minmax(0, 1fr)` for the single-column breakpoint.
- Add 320 px to the responsive regression set.

---

### AG1-007 — Site-map rows extend past the viewport and are clipped

- **Severity:** Low (confirmed geometry; visual clipping suspected)
- **Status:** FAIL (confirmed geometry)
- **Route:** `/sitemaps`
- **Affected source:** `src/pages/SiteMap.jsx`, `src/styles/global.css` (`.sitemap-link`, `body { overflow-x: hidden }`)

**Evidence**

- At 375 px: `.sitemap-link` and its parent list item extend to x=450; the external-link icon is at 420–433.
- At 320 px: the same row extends to x=449; `.sitemap-link-meta` ends at 336; icon/paths extend to 432.
- `documentElement.scrollWidth` remains 320/375 because `body` has `overflow-x: hidden` (line 34), so the content cannot be reached by scrolling.

The links remain clickable, but metadata and the trailing icon can be clipped or invisible. The audit could not detect a scrollable clipped container (`clippedCount: 0`) because the overflow is hidden at the body; this is why the finding is marked “clipping suspected” rather than confirmed visually.

**Reproduction**

1. Open `/sitemaps`.
2. Set the viewport to 320 or 375 px.
3. Inspect the right edge of any long site-map row.

**Expected:** Rows wrap or truncate cleanly within the viewport.

**Actual:** Rows measure ~415 px and extend to ~449 px; the overflow is masked by `body { overflow-x: hidden }`.

**Recommendation**

- Add `min-width: 0` to `.sitemap-link` and its flex children.
- Allow the label/meta to wrap or truncate with ellipsis.
- Avoid relying on `body { overflow-x: hidden }` to hide layout overflow; fix the offending row instead.
- Re-test with `overflow-x: visible` in DevTools to see what is actually clipped.

---

### AG1-008 — Mobile drawer is keyboard-focusable while closed and has no Escape/focus management

- **Severity:** Medium
- **Status:** FAIL (confirmed)
- **Route:** any route at 375 px
- **Affected source:** `src/components/Sidebar.jsx`, `src/components/SidebarContext.jsx`, `src/styles/global.css`

**Evidence**

Closed state at 375 px:

- Sidebar is translated off-screen (`left: -336`).
- `aria-hidden` is `null`; the drawer is not hidden from assistive technology.
- The first sidebar link still has `tabIndex = 0` and a truthy `offsetParent`, so keyboard users can tab into the off-screen drawer.

Open state:

- `aria-expanded="true"` on the trigger, overlay present, body scroll locked.
- `document.activeElement` was `BODY`, not the close button or first drawer link.
- Pressing **Escape** left the drawer open (`stillOpen: true`).
- Clicking the overlay closed it and restored body overflow.

There is no focus trap, no `inert`, no `aria-hidden` toggling, no focus return to the menu button, and no Escape handler.

**Reproduction**

1. Open any page at 375 px.
2. Press Tab repeatedly without opening the drawer; focus enters off-screen sidebar links.
3. Open the drawer, press Escape; it stays open.
4. Open the drawer and inspect `document.activeElement`; focus remains on `BODY`.

**Expected:** A closed drawer is removed from the tab order and accessibility tree. Opening it moves focus inside; Escape closes it; focus is trapped while open and returned to the menu trigger on close.

**Actual:** Hidden links remain focusable; Escape does nothing; focus is not managed.

**Recommendation**

- When the drawer is closed on mobile, apply `inert` (or `aria-hidden="true"` plus `tabIndex="-1"` on descendants) and restore focusability only when open.
- Move focus to the close button or first link when opening.
- Trap Tab/Shift+Tab inside the drawer.
- Close on Escape and return focus to the menu trigger.
- Consider `role="dialog"`/`aria-modal="true"` for the mobile drawer only; keep the desktop sidebar as navigation.

---

### AG1-009 — `/year/1st-year` renders “Page not found”

- **Severity:** Low
- **Status:** FAIL (confirmed)
- **Route:** `/year/1st-year`
- **Affected source:** `src/lib/meta.js`, `src/App.jsx`, `src/data/site.js`

**Evidence**

`/year/1st-year` renders H1 “Page not found”, title “Page Not Found | JNTUH Notes”, and the not-found page. Only `/year/1`, `/year/2`, `/year/3`, and `/year/4` work. The test brief cites `/year/1st-year` as an example public URL, and year IDs in `site.js` are numeric 1–4.

**Reproduction**

1. Navigate directly to `/year/1st-year`.
2. Observe the not-found page.

**Expected:** Either a 1st-year page or a redirect to `/year/1`.

**Actual:** 404 page.

**Recommendation**

- Add aliases (`1st-year`, `2nd-year`, `3rd-year`, `4th-year`) in `getYear()`/route handling and redirect to the numeric canonical path, or
- Document that only numeric URLs are supported and remove the slug example from public docs/tests.

---

### AG1-010 — Several plausible question-category URLs render 404

- **Severity:** Low
- **Status:** FAIL (confirmed), possibly by design
- **Routes:** `/questions/important-questions`, `/questions/previous-question-papers`, `/questions/mid-1`, `/questions/mid-2`, `/questions/semester`

**Evidence**

All five render H1 “Page not found”, title `Question Sets | JNTUH Notes`, and the generic question metadata. Only `guaranteed` and `short` exist in `QUESTION_CATEGORY_META` (`src/lib/seo.js`) and `getQuestionCategory()`.

**Reproduction**

Navigate to any of the five URLs above.

**Expected:** If these categories are planned, they should render content or redirect to the closest implemented category. If they are not planned, they should be genuine, clearly labelled 404s rather than inheriting “Question Sets” metadata.

**Actual:** 404 body with category-flavoured title/crumb.

**Recommendation**

- Implement the missing categories, or
- Redirect to `/questions/guaranteed` or `/questions/short` where appropriate and return a proper not-found head for unknown categories.
- Keep the 404 page's title/crumb consistent with a not-found state.

---

### AG1-011 — Searching “C++” is over-broad and poorly ranked

- **Severity:** Low
- **Status:** FAIL (confirmed)
- **Route:** `/search?q=C%2B%2B`

**Evidence**

- Query “C++” returns **463 results**, 17 subjects, 283 files, 300 displayed rows (truncated).
- The first result is “PROJECTS”, not a C/C++ document.
- Normalisation strips the `+` characters, so “C++” is effectively searched as “c”.

Other searches behave sensibly: DBMS 16, Machine Learning 6, Java 33, PPS 18, 1st year 105, OS 56, Unit 2 249, `unit-2` 249, `unit2` 1, “2 marks” 1, important questions 57, no-match empty state.

**Reproduction**

1. Search for `C++`.
2. Inspect the result count and first result.

**Expected:** C++-relevant results ranked first, or a clear “broad query” message.

**Actual:** Hundreds of low-relevance results; “PROJECTS” ranks first.

**Recommendation**

- Preserve `+` in normalisation or treat `c++` as a phrase token.
- Rank exact title/subject matches above incidental single-letter matches.
- Consider a minimum token length or “show more” cap for broad queries.
- Add a regression test for `C++`, `C#`, `.NET`, and other punctuation-heavy queries.

---

### AG1-012 — PDF preview modal lacks focus trap and focus return

- **Severity:** Low
- **Status:** FAIL (confirmed)
- **Route:** any subject page with a previewable document
- **Affected source:** `src/components/PdfViewer.jsx`

**Evidence**

- Opening the preview sets focus to the close button and `Escape` closes it.
- The dialog has `role="dialog"`, `aria-modal="true"`, and an `aria-label`.
- However, there is no focus trap; Tab can leave the dialog.
- Focus is not returned to the button that opened the modal.
- The backdrop wrapper uses `role="presentation"` with a click handler.

**Reproduction**

1. Open `/subject/year1/<PPS folder>`.
2. Click “Preview” on a document.
3. Tab past the modal controls; focus escapes to the page behind.
4. Close with Escape; focus does not return to the Preview button.

**Expected:** Focus stays inside the dialog while open and returns to the opener on close.

**Recommendation**

- Store the opener element and restore focus on close.
- Trap Tab/Shift+Tab within the dialog.
- Apply `inert` or `aria-hidden` to the background while open.
- Keep Escape handling and the existing close-button autofocus.

---

### AG1-013 — Admin login keeps the homepage title and lacks a main landmark

- **Severity:** Low
- **Status:** FAIL (confirmed)
- **Route:** `/admin` → `/admin/login`

**Evidence**

- `/admin` redirects to `/admin/login`.
- Document title remains `JNTUH Notes | B.Tech CSE & AIML Study Materials (R22)`.
- H1 is “Administrator sign in”.
- `main: false` — no `<main>` landmark.
- No authentication bypass was observed; `robots.txt` disallows `/admin`.

**Reproduction**

Navigate to `/admin`.

**Expected:** An admin-specific title and a proper main landmark; noindex remains.

**Actual:** Homepage title, no main landmark.

**Recommendation**

- Set a dedicated admin title/description and `noindex`.
- Wrap the admin login content in `<main>`.
- Keep the auth gate; ensure the admin layout is not indexable.

---

### AG1-014 — All SPA routes return HTTP 200 in development, including 404s

- **Severity:** Informational
- **Status:** OBSERVATION (dev only)
- **Routes:** `/definitely-not-a-page`, `/subject/year1/does-not-exist`, etc.

**Evidence**

Every tested route returned `document` status 200; the client rendered the not-found UI and set `robots: noindex, follow`.

**Impact:** This is normal for a Vite dev server with a history fallback. It becomes a real SEO issue only if the production host also returns 200 for unknown routes. `scripts/gen-seo.mjs` and Vercel rewrites need production verification.

**Recommendation**

- Verify production HTTP status for unknown routes and missing subjects.
- Ensure the host returns 404 (or a prerendered 404 page with a 404 status) for genuinely missing content.
- Keep `noindex` on not-found responses.

---

### AG1-015 — Theme comment says dark default; actual default is light

- **Severity:** Informational
- **Status:** OBSERVATION
- **Affected source:** `src/lib/theme.js`, `src/components/ThemeToggle.jsx`

**Evidence**

- `DEFAULT_THEME = "light"`.
- First visit: `theme=light`, label “Switch to dark mode”.
- Toggle: `theme=dark`, `ln:theme=dark`; reload preserves dark and label “Switch to light mode”.

**Impact:** Behaviour is correct; only the explanatory comment is stale.

**Recommendation:** Update the comment to match the actual default.

---

### AG1-016 — Short-questions notice has awkward copy and only one set

- **Severity:** Informational
- **Status:** OBSERVATION
- **Route:** `/questions/short`

**Evidence**

The notice reads:

> “Only 1 short-question set is published right now. More subjects are being prepared. let us know which subject you need.”

The lowercase “let” after a full stop is a copy defect. The page has one set, so the notice is prominent.

**Recommendation:** Change to “More subjects are being prepared. Let us know which subject you need.” Consider a more polished empty/partial-state message.

---

### AG1-017 — “Follow us / WhatsApp” appears inconsistently

- **Severity:** Informational
- **Status:** OBSERVATION
- **Routes:** multiple

**Evidence**

The footer social block appears on `/years`, `/year/1`, `/subject/...`, `/search`, `/questions/short`, `/sitemaps`, `/signup`, and `/forgot-password`, but is absent on `/`, `/signin`, `/questions/guaranteed`, and `/privacy-policy`. The `SocialChannels` component renders differently for the sidebar and footer variants.

**Impact:** The footer looks different page to page; users may not find the WhatsApp channel consistently.

**Recommendation:** Decide whether the social block belongs in the global footer. If yes, render it consistently; if no, remove it everywhere. Avoid layout-dependent rendering that hides support channels on high-traffic pages.

---

## 5. Coverage and pass/fail matrix

### 5.1 Route rendering

| Route | Expected | Result |
| --- | --- | --- |
| `/` | Home | PASS |
| `/years` | Year selection | PASS |
| `/year/1`–`/year/4` | Year subject lists | PASS |
| `/year/1st-year` | 1st year (brief example) | **FAIL — AG1-009** |
| Valid subject pages (`PPS`, Important Questions, learncode NOTES, R22 syllabus) | Subject detail + docs | PASS |
| `/subject/year1/does-not-exist` | Resource unavailable | PASS (expected 404 UI) |
| `/code` | Coding resources | PASS |
| `/search`, `/search?q=DBMS` | Search UI/results | PASS |
| `/questions/guaranteed`, `/questions/short` | Question sets | PASS |
| `/questions/important-questions`, `previous-question-papers`, `mid-1`, `mid-2`, `semester` | Question category | **FAIL — AG1-010** |
| `/signin`, `/signup`, `/forgot-password` | Auth UI | PASS (render/validation); **FAIL — AG1-002** (head) |
| `/account` | Redirect to sign-in | PASS (redirect); **FAIL — AG1-002** (head) |
| `/privacy-policy`, `/terms-and-conditions` | Legal pages | PASS (render); **FAIL — AG1-001** (content accuracy) |
| `/sitemaps` | Site map | PASS (desktop/filter); **FAIL — AG1-007** (mobile) |
| `/admin`, `/admin/login` | Admin gate | PASS (gate); **FAIL — AG1-013** (head/main) |
| `/definitely-not-a-page` | 404 UI | PASS (UI); **OBSERVATION — AG1-014** (HTTP 200 in dev) |

### 5.2 Functional checks

| Area | Result | Notes |
| --- | --- | --- |
| Console errors | PASS | No errors on tested routes. |
| Failed network requests | PASS | No failed requests on tested routes. |
| 4xx/5xx on tested routes | PASS | None observed. |
| H1 count | PASS | Exactly one H1 per tested page. |
| Duplicate IDs | PASS | None found. |
| Image alt text | PASS | No missing `alt` on tested pages. |
| Control labels | PASS | After accounting for wrapping labels; the sign-in checkbox is wrapped by its label, and search selects have visible labels. |
| `target="_blank"` safety | PASS | Tested external links include `noopener`/`noreferrer`. |
| Internal subject links | PASS | 54 unique links validated against `resources.json`; no invalid targets. |
| Search queries | PASS | 12 of 13 normal/edge queries sensible; “C++” fails relevance — AG1-011. |
| Search XSS handling | PASS | Query rendered as text; `window.__xss` undefined; no injected images. |
| Search long/special input | PASS | No crash; empty state shown. |
| Search filters | PASS | PDF filter 12 of 16; reset restores 16; year filter works. |
| Header search submit | PASS | Navigates to `/search?q=DBMS`. |
| Keyboard search | PASS | `/` focuses header search; Escape clears to `/search`. |
| Site map filter | PASS | “DBMS” → 1 match; no-match state; clear restores 106. |
| Site map TOC hashes | PASS | All 7 targets exist. |
| Question year filters | PASS | 25 sets total; 1st 7, 2nd 10, 3rd 7, 4th 1; selecting 2nd gives 10. |
| Subject document cards | PASS | 6 cards, 6 preview buttons, valid Drive open/download URLs. |
| PDF preview | PASS (functional) | iframe uses `/preview`; close works; **FAIL — AG1-012** (focus management). |
| Disabled SVP subject | PASS | Renders `DIV.subject-card.is-disabled`, `aria-disabled="true"`, not a link. |
| Theme toggle/persistence | PASS | Light → dark → reload keeps dark. |
| Auth validation | PASS | Empty/invalid sign-in, sign-up, and forgot-password fields show errors; password strength “Weak”. |
| `/account` redirect | PASS | `/signin?next=%2Faccount`; no session check exposed. |
| Open-redirect guard | PASS (source review) | `safeNext` rejects non-`/`, `//`, and backslash targets. |
| Mobile drawer overlay/scroll lock | PASS | Overlay closes; body overflow restored. |
| Mobile drawer keyboard/Escape | **FAIL — AG1-008** | Hidden links focusable; Escape does not close; focus not moved. |
| Responsive layout | **FAIL** | AG1-003, AG1-004, AG1-005, AG1-006, AG1-007. |
| Legal accuracy | **FAIL — AG1-001** | Policy contradicts actual account/analytics behaviour. |

### 5.3 Viewport summary

| Width | Result |
| ---: | --- |
| 320 | Fail: home (54 px), subject (up to 457 px), guaranteed questions (460 px), site map clipping |
| 375 | Fail: home (2 px), subject (556 px), guaranteed questions (460 px), site map clipping |
| 720 | Pass for header; home/question grids collapse |
| 721 | Fail: header (836 px) |
| 762 | Fail: header (836 px) |
| 768 | Fail: header (838 px) |
| 820 | Fail: header (836 px) |
| 900 | Pass |
| 1023 | Pass |
| 1024 | Pass |
| 1280 | Pass |

---

## 6. Console and network notes

- Across the 32-route matrix, console error arrays were empty, failed-request arrays were empty, and no 4xx/5xx responses were recorded.
- The app is an SPA; all routes returned HTTP 200 in dev, including not-found routes (AG1-014).
- External Google Drive links and the preview iframe were validated by URL shape; actual Drive availability, download success, and third-party HTTP status were not exercised.
- No credentials were submitted, so Firebase network calls for real sign-in/sign-up/password-reset were not triggered.
- No screenshots were created; visual conclusions are based on DOM geometry, computed styles, and source inspection.

---

## 7. Blocked / not tested

These areas require credentials, production infrastructure, or a visual browser tool and are explicitly **BLOCKED** for this run:

| Blocked area | Reason |
| --- | --- |
| Authenticated student dashboard/account/profile | No `TEST_USERNAME`/`TEST_PASSWORD`; cannot sign in. |
| Real Firebase sign-in, sign-up, email verification, password reset | Requires a real test account and mailbox; no credentials. |
| Firestore profile create/read/update | Requires authenticated Firebase session. |
| Authenticated admin area and admin actions | No admin credentials; only the login gate was inspected. |
| Admin authorization/security boundary | Out of scope for public-user QA; no authenticated session. |
| Production HTTP 404/rewrite behaviour | Dev server only; production Vercel rewrites not available. |
| Real `sitemap.xml` and prerendered per-route HTML | Generated at build time; not present in dev. |
| Visual pixel/screenshot review | Browser preview tool disconnected; screenshots intentionally not written. |
| Cross-browser testing | Chrome only. |
| Real device testing | Emulated viewports only. |
| External link reachability (Drive, WhatsApp, Telegram, results portal) | Out of scope; only URL shape/`rel` inspected. |
| Email delivery and rate limiting | Requires live backend/mailbox. |
| Payment/contact flows | No such flows exist on the public site. |

**Credentials required to unblock:** `TEST_USERNAME` and `TEST_PASSWORD` for a non-admin student account; separate admin credentials if authenticated admin testing is requested.

---

## 8. Recommendations, prioritized

### P0 — before public launch

1. **Fix the Privacy Policy (AG1-001).** This is the only High-severity finding and the only legal/compliance blocker. Disclose accounts, Firebase, GA4, first-party analytics, storage keys, retention, and consent.

### P1 — high-visibility quality

2. **Fix auth-page metadata (AG1-002).** Add route descriptors for `/signin`, `/signup`, `/forgot-password`, `/account`; keep `noindex`; fix breadcrumbs and Open Graph.
3. **Fix the header overflow (AG1-003).** Move the wrap breakpoint or let header actions shrink between 721 and 900 px.
4. **Fix mobile drawer accessibility (AG1-008).** `inert`/`aria-hidden` when closed, focus on open, focus trap, Escape to close, focus return.

### P2 — mobile layout

5. Fix subject-page URL wrapping (AG1-004).
6. Fix guaranteed-question row overflow and restore the missing `.qs-*` styles (AG1-005).
7. Fix homepage card min-width/CTA wrapping (AG1-006).
8. Fix site-map row wrapping/clipping (AG1-007).
9. Add `/year/1st-year` aliases or redirects (AG1-009).
10. Implement or redirect the missing question categories (AG1-010).

### P3 — polish

11. Improve C++ search normalisation/ranking (AG1-011).
12. Add PDF modal focus trap/return (AG1-012).
13. Add admin-specific head and `<main>` (AG1-013).
14. Confirm production 404 status (AG1-014).
15. Update theme comment, short-questions copy, and footer social consistency (AG1-015–AG1-017).

### Regression set to add

- 320, 375, 721, 768, 820, 900, and 1280 px on: `/`, `/sitemaps`, `/questions/guaranteed`, one subject page per year, `/signin`, `/signup`.
- Keyboard-only drawer test: Tab while closed, open, Escape, focus return.
- Search queries: `DBMS`, `C++`, `C#`, `Unit 2`, `unit-2`, no-match, XSS string.
- Auth metadata assertion: title must not contain “Page Not Found” on auth routes.
- `/account` unauthenticated redirect assertion.
- Site map filter + hash target assertion.

---

## 9. Evidence index

Raw CDP output is stored in `test-results/agent1-notes.txt`. Key sections:

- Route matrix (lines 1–61): titles, H1s, console/network, soft 404s.
- Search queries/empty/XSS/long input (lines 62–82).
- Site map filter, theme, subject preview, disabled SVP (lines 83–92).
- Auth pages and validation (lines 93–100).
- Responsive overflow (lines 114–129), mobile drawer (lines 130–134).
- A11y audit 1280/320/375/768 (lines 135–189).
- Site map clipping, target blank, hash targets, question filters, internal links (lines 190–206).

**Source files inspected (read-only):**

`src/App.jsx`, `src/lib/meta.js`, `src/lib/seo.js`, `src/lib/theme.js`, `src/lib/analytics.js`, `src/lib/userAuth.js`, `src/lib/userProfile.js`, `src/pages/Home.jsx`, `src/pages/SubjectPage.jsx`, `src/pages/QuestionsPage.jsx`, `src/pages/SiteMap.jsx`, `src/pages/PrivacyPolicy.jsx`, `src/pages/TermsConditions.jsx`, `src/pages/SignIn.jsx`, `src/pages/SignUp.jsx`, `src/pages/ForgotPassword.jsx`, `src/pages/Account.jsx`, `src/components/Header.jsx`, `src/components/Sidebar.jsx`, `src/components/SidebarContext.jsx`, `src/components/PdfViewer.jsx`, `src/styles/global.css`, `src/styles/global.css.original`, `src/data/site.js`, `src/data/questions.js`, `src/data/resources.json`, `index.html`, `public/robots.txt`, `package.json`.

---

## 10. Final assessment

**Public-user readiness: conditional.**

The core study-material experience works: browsing by year, opening subjects, searching, filtering, previewing documents, and reading legal pages. The most serious issue is not a crash but a **legal/compliance mismatch** in the Privacy Policy. The remaining defects are concentrated in responsive layout and accessibility, with auth-page metadata as the most visible SEO/UX bug.

**Recommended release gate:** fix AG1-001, AG1-002, AG1-003, AG1-005, and AG1-008 before calling the public site production-ready; schedule the remaining mobile and polish items in the next pass.
