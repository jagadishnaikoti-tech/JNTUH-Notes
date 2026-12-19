// PYQ practice sessions: users/{uid}/practiceSessions/{sessionId}
// Mode is PDF-only. No answers, marks, or marking schemes are stored.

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
import { loadFirestore } from "./firebase.js";
import {
  clampDurationSec,
  elapsedPracticeSec,
  plannedDurationFromMinutes,
} from "./practiceTimer.js";

const COLLECTION = "practiceSessions";
const ASSESSMENTS = new Set(["incomplete", "partial", "completed"]);

function cleanAssessment(value) {
  if (value == null || value === "") return null;
  return ASSESSMENTS.has(value) ? value : null;
}

function cleanPlannedDurationSec(value) {
  if (value == null || value === "") return null;
  const duration = Number(value);
  return Number.isInteger(duration) && duration >= 60 && duration <= 86400
    ? duration
    : null;
}

function newSessionId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    }
  } catch {
    /* fall through */
  }
  return `sess${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function sessionPayload(existing, patch) {
  return {
    mode: "pdf",
    fileId: existing.fileId,
    title: existing.title,
    yearId: existing.yearId ?? null,
    subject: existing.subject || "",
    startedAt: existing.startedAt,
    endedAt: patch.endedAt,
    durationSec: patch.durationSec,
    plannedDurationSec: existing.plannedDurationSec ?? null,
    selfScore: null,
    selfScoreMax: null,
    selfAssessment: patch.selfAssessment,
    status: patch.status,
    createdAt: existing.createdAt,
    updatedAt: patch.updatedAt,
  };
}

export async function listPracticeSessions() {
  return listStudentDocs(COLLECTION, (a, b) => {
    const aTime = a.startedAt?.toMillis?.() || 0;
    const bTime = b.startedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
}

export async function getPracticeSession(sessionId) {
  if (!isSafeDocId(sessionId)) {
    return studentFail("invalid-argument", "A valid session id is required.");
  }
  return readStudentDoc(COLLECTION, sessionId);
}

export async function getActivePracticeSession() {
  const listed = await listPracticeSessions();
  if (!listed.ok) return listed;
  const active = (listed.data || []).find((session) => session.status === "in-progress");
  return studentOk(active || null);
}

export async function startPracticeSession({
  fileId,
  title,
  yearId,
  subject,
  plannedDurationSec,
  durationMin,
} = {}) {
  if (!isResourceId(fileId)) {
    return studentFail("invalid-argument", "A valid document id is required.");
  }
  const cleanTitle = clipText(title, 300);
  if (!cleanTitle) {
    return studentFail("invalid-argument", "A paper title is required.");
  }
  const planned =
    cleanPlannedDurationSec(plannedDurationSec) ||
    plannedDurationFromMinutes(durationMin);
  if (!planned) {
    return studentFail("invalid-argument", "Choose a practice duration.");
  }

  const listed = await listPracticeSessions();
  if (!listed.ok) return listed;
  const active = (listed.data || []).find((session) => session.status === "in-progress");
  if (active) {
    if (active.fileId === fileId) {
      return studentOk(active);
    }
    return {
      ok: false,
      data: active,
      error: "Finish or abandon the current practice session before starting another paper.",
      code: "session-active",
    };
  }

  const sessionId = newSessionId();
  const stamp = await serverTimestamp();
  const { Timestamp } = await loadFirestore();
  return writeStudentDoc(COLLECTION, sessionId, {
    mode: "pdf",
    fileId,
    title: cleanTitle,
    yearId: optionalYearId(yearId),
    subject: clipText(subject, 80),
    startedAt: Timestamp.now(),
    endedAt: null,
    durationSec: null,
    plannedDurationSec: planned,
    selfScore: null,
    selfScoreMax: null,
    selfAssessment: null,
    status: "in-progress",
    createdAt: stamp,
    updatedAt: stamp,
  });
}

export async function finishPracticeSession(
  sessionId,
  { status = "completed", selfAssessment } = {}
) {
  if (!isSafeDocId(sessionId)) {
    return studentFail("invalid-argument", "A valid session id is required.");
  }
  const existing = await readStudentDoc(COLLECTION, sessionId);
  if (!existing.ok) return existing;
  if (!existing.data) return studentFail("not-found", "That practice session was not found.");
  if (existing.data.status !== "in-progress") {
    return studentOk(existing.data);
  }

  const nextStatus = status === "abandoned" ? "abandoned" : "completed";
  const assessment =
    nextStatus === "abandoned" ? null : cleanAssessment(selfAssessment);
  if (selfAssessment && nextStatus === "completed" && !assessment) {
    return studentFail("invalid-argument", "Choose a valid self-assessment.");
  }

  const stamp = await serverTimestamp();
  const { Timestamp } = await loadFirestore();
  const endedAt = Timestamp.now();
  const durationSec = clampDurationSec(
    elapsedPracticeSec({ ...existing.data, endedAt })
  );

  return updateStudentDoc(
    COLLECTION,
    sessionId,
    sessionPayload(existing.data, {
      endedAt,
      durationSec,
      selfAssessment: assessment,
      status: nextStatus,
      updatedAt: stamp,
    })
  );
}

export async function removePracticeSession(sessionId) {
  if (!isSafeDocId(sessionId)) {
    return studentFail("invalid-argument", "A valid session id is required.");
  }
  return deleteStudentDoc(COLLECTION, sessionId);
}
