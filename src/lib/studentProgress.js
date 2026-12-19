// Student study progress: users/{uid}/progress/{fileId}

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

const COLLECTION = "progress";

export async function listProgress() {
  return listStudentDocs(COLLECTION, (a, b) => {
    const aTime = a.updatedAt?.toMillis?.() || 0;
    const bTime = b.updatedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
}

export async function getProgress(fileId) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  return readStudentDoc(COLLECTION, fileId);
}

export async function saveProgress({ fileId, status, yearId, subject } = {}) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  const nextStatus = status === "done" ? "done" : "opened";
  const existing = await readStudentDoc(COLLECTION, fileId);
  if (!existing.ok) return existing;
  const stamp = await serverTimestamp();
  return writeStudentDoc(COLLECTION, fileId, {
    fileId,
    status: nextStatus,
    yearId: optionalYearId(yearId),
    subject: clipText(subject, 80),
    createdAt: existing.data?.createdAt || stamp,
    updatedAt: stamp,
  });
}

export async function removeProgress(fileId) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  return deleteStudentDoc(COLLECTION, fileId);
}
