# PDF Preview Modal — Phase 7 Production Deployment Verification

**Website:** https://jntuh-notes.vercel.app  
**Expected commit:** `17450b16ab7bb728a43865ca0d9e4b40a79add40`  
**Commit message:** Add universal PDF preview modal  
**Date:** 2026-12-18  
**Mode:** READ ONLY — no source changes, no manual deploy, no commit/push

---

## Scope note (important)

This report covers **deployment verification only**:

- Whether Vercel Production built and published commit `17450b16`
- Whether the production domain serves that build
- Whether key routes return HTTP success

It does **not** cover interactive/visual PDF modal QA on production (open preview, Escape, Drive iframe content, responsive layouts). That work was Phase 3 (local) and is out of scope here.

---

## Verdict

### **DEPLOYED — Production serves commit 17450b16**

Latest GitHub Production deployment for this repo is SHA `17450b16…`, Vercel reports **success**, and `https://jntuh-notes.vercel.app` serves hashed assets that match the local production build of that commit (including modal CSS/JS markers). No deployment errors observed.

---

## 1. Latest Vercel production deployment

Source: GitHub Deployments API (`environment=Production`).

| Field | Value |
|-------|--------|
| Deployment ID | `8667183504` |
| Git SHA | `17450b16ab7bb728a43865ca0d9e4b40a79add40` |
| Ref | same SHA |
| Creator | `vercel[bot]` |
| Created | 2026-12-18T15:32:45Z |
| Status state | **`success`** |
| Status description | Deployment has completed |
| Vercel status context | `Vercel` → success |
| Dashboard | https://vercel.com/jagadish4/jntuh-notes/3fxnRA136cJUvTpv9ahxdJvMTFHK |
| Deployment hostname (from status) | `https://jntuh-notes-k9ucr76rb-jagadish4.vercel.app` |

This is the **newest** Production deployment; previous was `99ba016` (theme commit).

**Commit match:** Exact match to expected `17450b16`.  
**Ready / success:** Confirmed via GitHub deployment status `success` and commit status `state: success`.

---

## 2. Production domain alignment

| Check | Result |
|-------|--------|
| Production URL | https://jntuh-notes.vercel.app |
| Serves app HTML | Yes (HTTP 200) |
| CSS asset | `assets/index-CCqhVKD6.css` |
| JS asset | `assets/index-DQoZEtwj.js` |
| Matches local `dist/` from build of this commit | **Yes** (same hashed filenames) |
| CSS contains fixed `.viewer-wrap` | **Yes** (`position:fixed`) |
| JS contains modal markers | **Yes** (`createPortal`, `Open PDF`, `Loading preview`) |

**Note:** The per-deployment hostname returned by GitHub (`jntuh-notes-k9ucr76rb-…vercel.app`) responded with Vercel UI/auth HTML rather than the public app (likely Deployment Protection on non-alias hosts). The **public production alias** `jntuh-notes.vercel.app` serves the application correctly and matches the `17450b16` asset fingerprint. That is sufficient to conclude the production domain points at the successful build for this commit.

---

## 3. HTTP HEAD — production routes

Base: `https://jntuh-notes.vercel.app`

| Path | Status | Notes |
|------|--------|-------|
| `/` | **200** | `Server: Vercel`; cache HIT/MISS observed |
| `/year/1` | **200** | |
| `/year/2` | **200** | |
| `/year/3` | **200** | |
| `/year/4` | **200** | |

No 4xx/5xx on the requested HEAD checks.

---

## 4. Deployment errors

**None found.**

- GitHub/Vercel status for `17450b16`: success  
- Production routes: 200  
- Asset fingerprint aligns with the committed modal build  

---

## 5. What this phase does **not** claim

| Claim | Status |
|-------|--------|
| Production PDF modal UX verified in browser | **Not tested in Phase 7** |
| Drive iframe content on production | **Not tested** |
| Escape / backdrop / scroll lock on production | **Not tested** |
| Mobile layout on production | **Not tested** |

Those require a separate production visual QA pass if desired.

---

## 6. Restrictions honored

Read-only verification; no source edits; no manual Vercel deploy; no settings changes; no commit/push.

---

## Summary

| Requirement | Result |
|-------------|--------|
| Latest Production deployment | Found |
| Git commit is `17450b16` | **Confirmed** |
| Deployment Ready/success | **Confirmed** |
| Production domain on that build | **Confirmed** (asset match) |
| HEAD `/` and `/year/1`–`/year/4` | **All 200** |
| Deployment errors | **None** |

**DEPLOYED**
