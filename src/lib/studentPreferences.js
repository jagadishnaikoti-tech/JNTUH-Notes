// Academic preferences: users/{uid}/preferences/academic
// Stored in an owner subcollection because the parent profile document remains
// admin-write-only. Auth display-name logic is unchanged.

import {
  optionalYearId,
  readStudentDoc,
  serverTimestamp,
  studentFail,
  studentOk,
  writeStudentDoc,
} from "./studentDb.js";

const COLLECTION = "preferences";
const DOC_ID = "academic";

function optionalSemester(value) {
  if (value == null || value === "") return null;
  const semester = Number(value);
  return semester === 1 || semester === 2 ? semester : null;
}

export async function loadAcademicPreferences() {
  const result = await readStudentDoc(COLLECTION, DOC_ID);
  if (!result.ok) return result;
  if (!result.data) {
    return studentOk({ yearId: null, semester: null });
  }
  return studentOk({
    yearId: optionalYearId(result.data.yearId),
    semester: optionalSemester(result.data.semester),
    createdAt: result.data.createdAt || null,
    updatedAt: result.data.updatedAt || null,
  });
}

export async function saveAcademicPreferences({ yearId, semester } = {}) {
  const nextYear = optionalYearId(yearId);
  const nextSemester = optionalSemester(semester);
  if (yearId != null && yearId !== "" && nextYear == null) {
    return studentFail("invalid-argument", "Choose a year from 1st to 4th.");
  }
  if (semester != null && semester !== "" && nextSemester == null) {
    return studentFail("invalid-argument", "Choose semester 1 or 2.");
  }

  const existing = await readStudentDoc(COLLECTION, DOC_ID);
  if (!existing.ok) return existing;
  const stamp = await serverTimestamp();
  return writeStudentDoc(COLLECTION, DOC_ID, {
    yearId: nextYear,
    semester: nextSemester,
    createdAt: existing.data?.createdAt || stamp,
    updatedAt: stamp,
  });
}
