// Student bookmarks: users/{uid}/bookmarks/{fileId}
// Document id is the catalog fileId. Drive URLs are not stored.

import {
  clipText,
  deleteStudentDoc,
  isResourceId,
  listStudentDocs,
  optionalYearId,
  readStudentDoc,
  serverTimestamp,
  studentFail,
  studentOk,
  writeStudentDoc,
} from "./studentDb.js";

const COLLECTION = "bookmarks";

function cleanBookmark(input) {
  const fileId = clipText(input?.fileId, 64);
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  const title = clipText(input?.title, 300);
  if (!title) {
    return studentFail("invalid-argument", "A document title is required.");
  }
  return studentOk({
    fileId,
    title,
    ext: clipText(input?.ext, 20),
    path: clipText(input?.path, 500),
    groupId: clipText(input?.groupId, 40),
    folderId: isResourceId(clipText(input?.folderId, 64))
      ? clipText(input?.folderId, 64)
      : "",
    yearId: optionalYearId(input?.yearId),
    subject: clipText(input?.subject, 80),
  });
}

export async function listBookmarks() {
  return listStudentDocs(COLLECTION, (a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0;
    const bTime = b.createdAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
}

export async function getBookmark(fileId) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  return readStudentDoc(COLLECTION, fileId);
}

export async function saveBookmark(input) {
  const cleaned = cleanBookmark(input);
  if (!cleaned.ok) return cleaned;
  const existing = await readStudentDoc(COLLECTION, cleaned.data.fileId);
  if (!existing.ok) return existing;
  // fileId is the document id, so a second save cannot create a duplicate.
  if (existing.data) return studentOk(existing.data);
  const stamp = await serverTimestamp();
  return writeStudentDoc(COLLECTION, cleaned.data.fileId, {
    ...cleaned.data,
    createdAt: stamp,
    updatedAt: stamp,
  });
}

export async function removeBookmark(fileId) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  return deleteStudentDoc(COLLECTION, fileId);
}
