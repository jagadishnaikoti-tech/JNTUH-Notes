// ---------------------------------------------------------------------------
// Route -> SEO resolver for the React app.
//
// Turns a pathname into a route descriptor using the real content metadata,
// then asks the shared, dependency-free src/lib/seo.js module for the
// title/description/canonical/robots/JSON-LD. The visible Breadcrumbs
// component and the build-time generator use the same descriptor + builders,
// so the client-rendered <head> and the prerendered HTML never diverge.
// ---------------------------------------------------------------------------

import { getResourceByFolderId, getYear } from "../data/site.js";
import {
  QUESTION_CATEGORY_META,
  buildCrumbs,
  normalizePath,
  seoFor,
} from "./seo.js";

/** Build a self-contained descriptor for a pathname. */
export function describeRoute(pathname) {
  const path = normalizePath(pathname);

  switch (path) {
    case "/":
      return { kind: "home", path };
    case "/years":
      return { kind: "years", path };
    case "/code":
      return { kind: "code", path };
    case "/results":
      return { kind: "results", path };
    case "/search":
      return { kind: "search", path };
    case "/sitemaps":
      return { kind: "sitemaps", path };
    case "/signin":
      return { kind: "signin", path };
    case "/signup":
      return { kind: "signup", path };
    case "/forgot-password":
      return { kind: "forgot-password", path };
    case "/account":
      return { kind: "account", path };
    case "/dashboard":
      return { kind: "dashboard", path };
    case "/notes":
      return { kind: "notes", path };
    case "/exams":
      return { kind: "exams", path };
    case "/practice":
      return { kind: "practice", path };
    case "/privacy-policy":
      return { kind: "privacy", path };
    case "/terms-and-conditions":
      return { kind: "terms", path };
    default:
      break;
  }

  // Admin area (noindex). Keep labels aligned with real admin pages.
  if (path === "/admin" || path.startsWith("/admin/")) {
    const labels = {
      "/admin": "Administration",
      "/admin/login": "Admin Login",
      "/admin/dashboard": "Dashboard",
      "/admin/analytics": "Analytics",
      "/admin/pdf-activity": "PDF Activity",
      "/admin/channels": "Channels",
    };
    return {
      kind: "admin",
      path,
      label: labels[path] || "Administration",
    };
  }

  if (path.startsWith("/practice/")) {
    return { kind: "practice", path: "/practice" };
  }

  const questionMatch = /^\/questions\/([^/]+)$/.exec(path);
  if (questionMatch) {
    const categoryId = questionMatch[1];
    return { kind: "questions", path, categoryId };
  }

  const yearMatch = /^\/year\/([^/]+)$/.exec(path);
  if (yearMatch) {
    let year = getYear(yearMatch[1]);
    // Support year name aliases: "1st-year", "2nd-year", "3rd-year", "4th-year"
    if (!year) {
      const nameToId = {
        "1st-year": 1,
        "2nd-year": 2,
        "3rd-year": 3,
        "4th-year": 4,
      };
      const aliasId = nameToId[yearMatch[1]];
      if (aliasId !== undefined) {
        year = getYear(String(aliasId));
      }
    }
    if (year) {
      return {
        kind: "year",
        path,
        yearId: String(year.id),
        yearName: year.name,
      };
    }
    return { kind: "notfound", path };
  }

  const subjectMatch = /^\/subject\/([^/]+)\/([^/]+)$/.exec(path);
  if (subjectMatch) {
    const [, groupId, folderId] = subjectMatch;
    const resource = getResourceByFolderId(folderId);
    if (resource) {
      const ym = /^year(\d)$/.exec(groupId);
      const year = ym ? getYear(ym[1]) : null;
      return {
        kind: "subject",
        path,
        groupId,
        label: resource.label,
        yearId: year ? String(year.id) : undefined,
        yearName: year ? year.name : undefined,
      };
    }
  }

  return { kind: "notfound", path };
}

/** Resolve { title, description, canonical, robots, jsonLd, crumbs, ... }. */
export function getRouteMeta(pathname) {
  const descriptor = describeRoute(pathname);
  return { ...seoFor(descriptor), crumbs: buildCrumbs(descriptor), descriptor };
}

export { QUESTION_CATEGORY_META };
