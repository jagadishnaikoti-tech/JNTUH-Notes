// Node-safe previous-question-paper listing for the public catalog API.
// Reads the same resources.json inventory the website uses. No Drive URLs
// are invented; each paper keeps the catalog view and download links.

import { createRequire } from "node:module";
import { isPyqRecord } from "./pyqMatch.js";

const require = createRequire(import.meta.url);
const resources = require("../data/resources.json");

const YEAR_NAMES = {
  1: "1st Year",
  2: "2nd Year",
  3: "3rd Year",
  4: "4th Year",
};

const SITE_ORIGIN = "https://jntuh-notes.vercel.app";

function walkFiles(nodes, visit) {
  for (const node of nodes || []) {
    if (!node) continue;
    if (node.type === "folder") {
      walkFiles(node.children, visit);
      continue;
    }
    visit(node);
  }
}

export function listCatalogPyqPapers() {
  const papers = [];
  const seen = new Set();

  for (const [groupId, items] of Object.entries(resources.groups || {})) {
    const yearMatch = /^year([1-4])$/.exec(groupId);
    if (!yearMatch) continue;
    const yearId = Number(yearMatch[1]);
    const year = YEAR_NAMES[yearId];

    for (const item of items || []) {
      if (!item?.folderId) continue;
      walkFiles(item.files, (node) => {
        if (!node.fileId || seen.has(node.fileId)) return;
        const record = {
          fileId: node.fileId,
          title: node.title || "",
          path: node.path || "",
          ext: String(node.ext || "").toLowerCase(),
          subject: item.label || "",
          year,
          yearId,
          groupId,
          folderId: item.folderId,
          url: node.url || "",
          downloadUrl: node.downloadUrl || "",
          bytes: node.bytes ?? null,
        };
        if (!isPyqRecord(record)) return;
        seen.add(node.fileId);
        papers.push({
          ...record,
          previewUrl: `https://drive.google.com/file/d/${node.fileId}/preview`,
          siteUrl: `${SITE_ORIGIN}/subject/${groupId}/${item.folderId}`,
        });
      });
    }
  }

  papers.sort((a, b) => {
    const yearCmp = Number(a.yearId || 0) - Number(b.yearId || 0);
    if (yearCmp) return yearCmp;
    const subjectCmp = String(a.subject || "").localeCompare(String(b.subject || ""));
    if (subjectCmp) return subjectCmp;
    return String(a.title || "").localeCompare(String(b.title || ""));
  });

  return papers;
}

export function filterCatalogPyqPapers(papers, { yearId, subject } = {}) {
  const year = yearId == null || yearId === "" ? null : Number(yearId);
  const subjectNeedle = String(subject || "").trim().toLowerCase();
  return papers.filter((paper) => {
    if (year != null && Number.isInteger(year) && paper.yearId !== year) return false;
    if (subjectNeedle && String(paper.subject || "").toLowerCase() !== subjectNeedle) {
      return false;
    }
    return true;
  });
}

export function catalogGeneratedAt() {
  return resources.generatedAt || null;
}
