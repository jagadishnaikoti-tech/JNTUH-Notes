// Student exam schedules: users/{uid}/exams/{examId}
// Dates are Asia/Kolkata calendar values plus a UTC `startsAt` instant.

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
import {
  STUDENT_TIME_ZONE,
  isExamDate,
  isExamTime,
  kolkataDateTimeToUtcDate,
  normalizeExamTime,
} from "./studentTime.js";
import { loadFirestore } from "./firebase.js";

const COLLECTION = "exams";

function cleanExam(input) {
  const title = clipText(input?.title, 160);
  if (!title) return studentFail("invalid-argument", "An exam title is required.");
  const subject = clipText(input?.subject, 80);
  if (!subject) return studentFail("invalid-argument", "A subject is required.");
  const examDate = clipText(input?.examDate, 10);
  if (!isExamDate(examDate)) {
    return studentFail("invalid-argument", "Use a valid exam date (YYYY-MM-DD).");
  }
  const examTime = normalizeExamTime(input?.examTime);
  if (!examTime || !isExamTime(examTime)) {
    return studentFail("invalid-argument", "Use a valid exam time (HH:mm).");
  }
  const folderId = clipText(input?.folderId, 64);
  if (folderId && !isResourceId(folderId)) {
    return studentFail("invalid-argument", "A valid subject folder id is required.");
  }
  return studentOk({
    title,
    subject,
    subjectCode: clipText(input?.subjectCode, 40),
    yearId: optionalYearId(input?.yearId),
    folderId,
    examDate,
    examTime,
    timeZone: STUDENT_TIME_ZONE,
    venue: clipText(input?.venue, 120),
    notes: clipText(input?.notes, 500),
  });
}

async function startsAtFromExam(examDate, examTime) {
  const instant = kolkataDateTimeToUtcDate(examDate, examTime);
  if (!instant) return null;
  const { Timestamp } = await loadFirestore();
  return Timestamp.fromDate(instant);
}

function newExamId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    }
  } catch {
    /* fall through */
  }
  return `exam${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export async function listExams() {
  return listStudentDocs(COLLECTION, (a, b) => {
    const dateCmp = String(a.examDate || "").localeCompare(String(b.examDate || ""));
    if (dateCmp) return dateCmp;
    return String(a.examTime || "").localeCompare(String(b.examTime || ""));
  });
}

export async function getExam(examId) {
  if (!isSafeDocId(examId)) {
    return studentFail("invalid-argument", "A valid exam id is required.");
  }
  return readStudentDoc(COLLECTION, examId);
}

export async function createExam(input) {
  const cleaned = cleanExam(input);
  if (!cleaned.ok) return cleaned;
  const startsAt = await startsAtFromExam(cleaned.data.examDate, cleaned.data.examTime);
  if (!startsAt) {
    return studentFail("invalid-argument", "Could not convert that exam time.");
  }
  const examId = newExamId();
  const stamp = await serverTimestamp();
  return writeStudentDoc(COLLECTION, examId, {
    ...cleaned.data,
    startsAt,
    createdAt: stamp,
    updatedAt: stamp,
  });
}

export async function updateExam(examId, input) {
  if (!isSafeDocId(examId)) {
    return studentFail("invalid-argument", "A valid exam id is required.");
  }
  const existing = await readStudentDoc(COLLECTION, examId);
  if (!existing.ok) return existing;
  if (!existing.data) return studentFail("not-found", "That exam was not found.");
  const cleaned = cleanExam({ ...existing.data, ...input });
  if (!cleaned.ok) return cleaned;
  const startsAt = await startsAtFromExam(cleaned.data.examDate, cleaned.data.examTime);
  if (!startsAt) {
    return studentFail("invalid-argument", "Could not convert that exam time.");
  }
  const stamp = await serverTimestamp();
  return updateStudentDoc(COLLECTION, examId, {
    ...cleaned.data,
    startsAt,
    createdAt: existing.data.createdAt,
    updatedAt: stamp,
  });
}

export async function removeExam(examId) {
  if (!isSafeDocId(examId)) {
    return studentFail("invalid-argument", "A valid exam id is required.");
  }
  return deleteStudentDoc(COLLECTION, examId);
}
