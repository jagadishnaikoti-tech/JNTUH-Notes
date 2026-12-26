// Previous-year paper matching over the existing crawled catalog.
// Shared by the Practice Arena and the jntuhiq.com catalog API.
// Nothing here invents titles, file ids, or Drive URLs.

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
