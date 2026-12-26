// Previous-year papers derived from the existing crawled catalog.
// Nothing here invents titles, file ids, or Drive URLs.

import { FILE_RECORDS } from "./search.js";
import { isPyqRecord } from "./pyqMatch.js";

export { isPyqRecord };

export function listPyqPapers() {
  return FILE_RECORDS.filter(isPyqRecord).sort((a, b) => {
    const yearCmp = Number(a.yearId || 0) - Number(b.yearId || 0);
    if (yearCmp) return yearCmp;
    const subjectCmp = String(a.subject || "").localeCompare(String(b.subject || ""));
    if (subjectCmp) return subjectCmp;
    return String(a.title || "").localeCompare(String(b.title || ""));
  });
}

export function getPyqPaper(fileId) {
  if (!fileId) return null;
  return listPyqPapers().find((paper) => paper.fileId === fileId) || null;
}
