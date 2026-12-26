# PDF Download Authentication — Phase 7 Deployment Report

**Project:** JNTUH Notes  
**Date:** 2026-12-18  
**Production:** https://jntuh-notes.vercel.app  
**Expected commit:** `944232b5380d78364e124b4dfe978d1c37f2ad4b`  
**Mode:** READ ONLY — no file edits, Firebase changes, manual deploys, commit, or push

---

## Verdict

### **DEPLOYED**

Latest Vercel **Production** deployment is for commit `944232b`, status **success** (“Deployment has completed”). The production alias serves the same JS bundle fingerprint as the local build of that commit, and the gated Download strings are present in the production bundle.

---

## Scope distinction

| This phase (deployment verification) | Not in this phase |
|--------------------------------------|-------------------|
| Commit on Production deployment | Authenticated email/password download E2E |
| Deployment Ready / success | Google Sign-In download E2E |
| Production alias serving latest build | Full guest Download UX re-test on production |
| HTTP availability of key routes | Drive download completion |

Authenticated download testing remains **BLOCKED / out of scope** here (no test credentials; Phase 3 limitation).

---

## 1. Latest Vercel production deployment

| Field | Value |
|-------|--------|
| Source | GitHub Deployments API (`environment=Production`) |
| Deployment id | `8669256254` |
| Git SHA | **`944232b5380d78364e124b4dfe978d1c37f2ad4b`** |
| Created | `2026-12-18T16:57:18Z` |
| Creator | `vercel[bot]` |
| Status state | **`success`** |
| Status description | Deployment has completed |
| Deployment hostname | `https://jntuh-notes-ip0m7a3c1-jagadish4.vercel.app` |
| Matches expected commit? | **YES** |

Previous Production deployment was `17450b1` (PDF preview modal) — superseded by `944232b`.

---

## 2. Production domain alignment

| Check | Result |
|-------|--------|
| Alias | `https://jntuh-notes.vercel.app` |
| Serves latest successful Production deploy | **YES** (asset fingerprint match) |
| Production JS bundle | `assets/index-BtgyeMBV.js` |
| Local build of `944232b` | `dist/assets/index-BtgyeMBV.js` |
| Fingerprint match | **Exact** |
| Bundle contains download gate | **YES** — matches `Sign in to download` / `jntuh_pending_download` / `Checking sign-in before download` / `signin?next=` |

Note: The per-deployment `*.vercel.app` hostname may be team-SSO walled; the public production alias was used for HTTP and asset checks.

---

## 3. HTTP HEAD responses

Base: `https://jntuh-notes.vercel.app`

| Path | Status | Notes |
|------|--------|-------|
| `/` | **200** | OK |
| `/signin` | **200** | OK |
| `/signup` | **200** | OK |
| `/year/1` | **200** | OK |
| `/year/2` | **200** | OK |
| `/year/3` | **200** | OK |
| `/year/4` | **200** | OK |

All responses included Vercel edge headers (`x-vercel-id`, region `bom1`).

---

## 4. Deployment errors

| Item | Result |
|------|--------|
| Failed / error deployment status for `944232b` | **None observed** |
| Route HEAD failures | **None** |
| Commit mismatch | **None** |

`npx vercel ls` was not used for the final verdict (CLI install hung locally). GitHub Deployments API + production asset fingerprint were sufficient.

---

## 5. Restrictions honored

Read-only; no source edits; no Firebase changes; no manual deploy trigger; no commit or push.

---

## Final status

**DEPLOYED**
