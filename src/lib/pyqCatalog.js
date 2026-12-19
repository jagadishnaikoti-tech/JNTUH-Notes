// Previous-year papers derived from the existing crawled catalog.
// Nothing here invents titles, file ids, or Drive URLs.

import { FILE_RECORDS } from "./search.js";

const YEAR_GROUP = /^year[1-4]$/;
const PYQ_FOLDER =
  /(previous question papers|model papers|pvs qps|prvs qp(?:'s)?|\/pyqp\/|\/pyq\/)/i;
const PYQ_TITLE =
  /(pyqp|\bpyq\b|previous question papers?|question papers?|sample q(?:uestion)? paper|model(?:\s+question)? papers?|\br22 qp\b|\bqp\.pdf$)/i;
const IMPORTANT_ONLY = /(\bimpq?\b|important)/i;
const OSI_MODEL = /\bosi model\b/i;

export function isPyqRecord(record) {
  if (!record?.fileId || !YEAR_GROUP.test(record.groupId || "")) return false;
  const subject = String(record.subject || "");
  const path = String(record.path || "");
  const title = String(record.title || "");
  if (OSI_MODEL.test(title) || OSI_MODEL.test(path)) return false;
  const dedicatedFolder = /previous question papers/i.test(subject);
  if (IMPORTANT_ONLY.test(title) && !dedicatedFolder) return false;
  return (
    dedicatedFolder ||
    PYQ_FOLDER.test(subject) ||
    PYQ_FOLDER.test(path) ||
    PYQ_TITLE.test(title) ||
    PYQ_TITLE.test(path)
  );
}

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
