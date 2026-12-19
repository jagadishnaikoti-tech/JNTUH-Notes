// Student personal notes: users/{uid}/notes/{noteId}
// Notes are private to the owner. Bodies are never copied into analytics.

import {
  clipText,
  deleteStudentDoc,
  isResourceId,
  isSafeDocId,
  listStudentDocs,
  optionalYearId,
  readStudentDoc,
  serverTimestamp,
  studentFail,
  studentOk,
  updateStudentDoc,
  writeStudentDoc,
} from "./studentDb.js";

const COLLECTION = "notes";

function parsePageNumber(value) {
  if (value == null || value === "") return { ok: true, page: null };
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1 || page > 5000) {
    return { ok: false, page: null };
  }
  return { ok: true, page };
}

function cleanNote(input) {
  const fileId = clipText(input?.fileId, 64);
  const parsedPage = parsePageNumber(input?.pageNumber);
  if (!parsedPage.ok) {
    return studentFail(
      "invalid-argument",
      "Page number must be a whole number from 1 to 5000."
    );
  }
  const pageNumber = parsedPage.page;
  const kind = pageNumber != null || input?.kind === "page-ref" ? "page-ref" : "note";
  const title = clipText(input?.title, 200);
  const body = clipText(input?.body, 4000);
  if (!title) {
    return studentFail("invalid-argument", "A note title is required.");
  }
  if (fileId && !isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  if (kind === "page-ref" && (!isResourceId(fileId) || pageNumber == null)) {
    return studentFail(
      "invalid-argument",
      "A page reference needs a document and a page number."
    );
  }
  return studentOk({
    kind,
    fileId: fileId || "",
    pageNumber,
    title,
    body,
    yearId: optionalYearId(input?.yearId),
    subject: clipText(input?.subject, 80),
  });
}

function newNoteId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    }
  } catch {
    /* fall through */
  }
  return `note${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export async function listNotes() {
  return listStudentDocs(COLLECTION, (a, b) => {
    const aTime = a.updatedAt?.toMillis?.() || 0;
    const bTime = b.updatedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
}

export async function getNote(noteId) {
  if (!isSafeDocId(noteId)) {
    return studentFail("invalid-argument", "A valid note id is required.");
  }
  return readStudentDoc(COLLECTION, noteId);
}

export async function createNote(input) {
  const cleaned = cleanNote(input);
  if (!cleaned.ok) return cleaned;
  const noteId = newNoteId();
  const stamp = await serverTimestamp();
  return writeStudentDoc(COLLECTION, noteId, {
    ...cleaned.data,
    createdAt: stamp,
    updatedAt: stamp,
  });
}

export async function updateNote(noteId, input) {
  if (!isSafeDocId(noteId)) {
    return studentFail("invalid-argument", "A valid note id is required.");
  }
  const existing = await readStudentDoc(COLLECTION, noteId);
  if (!existing.ok) return existing;
  if (!existing.data) return studentFail("not-found", "That note was not found.");
  const cleaned = cleanNote({ ...existing.data, ...input });
  if (!cleaned.ok) return cleaned;
  const stamp = await serverTimestamp();
  return updateStudentDoc(COLLECTION, noteId, {
    ...cleaned.data,
    createdAt: existing.data.createdAt,
    updatedAt: stamp,
  });
}

export async function removeNote(noteId) {
  if (!isSafeDocId(noteId)) {
    return studentFail("invalid-argument", "A valid note id is required.");
  }
  return deleteStudentDoc(COLLECTION, noteId);
}
