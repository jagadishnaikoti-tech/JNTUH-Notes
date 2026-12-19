// Recently viewed activity: users/{uid}/activity/{fileId}
// One document per catalog file keeps the list bounded without storing URLs.

import {
  clipText,
  deleteStudentDoc,
  isResourceId,
  listStudentDocs,
  optionalYearId,
  readStudentDoc,
  serverTimestamp,
  studentFail,
  writeStudentDoc,
} from "./studentDb.js";

const COLLECTION = "activity";
const MAX_ACTIVITY = 30;
const ACTIONS = new Set(["view", "open", "download"]);

export async function listActivity() {
  const result = await listStudentDocs(COLLECTION, (a, b) => {
    const aTime = a.viewedAt?.toMillis?.() || 0;
    const bTime = b.viewedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
  if (!result.ok) return result;
  return { ...result, data: result.data.slice(0, MAX_ACTIVITY) };
}

export async function recordActivity({
  fileId,
  title,
  action = "view",
  groupId,
  folderId,
  yearId,
  subject,
} = {}) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  const cleanTitle = clipText(title, 300);
  if (!cleanTitle) {
    return studentFail("invalid-argument", "A document title is required.");
  }
  const existing = await readStudentDoc(COLLECTION, fileId);
  if (!existing.ok) return existing;
  const stamp = await serverTimestamp();
  const saved = await writeStudentDoc(COLLECTION, fileId, {
    fileId,
    title: cleanTitle,
    action: ACTIONS.has(action) ? action : "view",
    groupId: clipText(groupId, 40),
    folderId: isResourceId(clipText(folderId, 64)) ? clipText(folderId, 64) : "",
    yearId: optionalYearId(yearId),
    subject: clipText(subject, 80),
    viewedAt: stamp,
    createdAt: existing.data?.createdAt || stamp,
    updatedAt: stamp,
  });
  if (!saved.ok) return saved;

  const listed = await listStudentDocs(COLLECTION, (a, b) => {
    const aTime = a.viewedAt?.toMillis?.() || 0;
    const bTime = b.viewedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
  if (listed.ok && listed.data.length > MAX_ACTIVITY) {
    const extras = listed.data.slice(MAX_ACTIVITY);
    await Promise.all(extras.map((row) => deleteStudentDoc(COLLECTION, row.id)));
  }
  return saved;
}

export async function removeActivity(fileId) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  return deleteStudentDoc(COLLECTION, fileId);
}
