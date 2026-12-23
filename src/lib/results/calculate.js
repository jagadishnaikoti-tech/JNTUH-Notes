// Deterministic regulation-aware SGPA/CGPA/backlog/credits calculations.
// Clean-room implementation. No external deps.

export const GRADE_POINT_MAPS = Object.freeze({
  R18: Object.freeze({
    regulation: "R18",
    grades: Object.freeze({
      O: 10,
      "A+": 9,
      A: 8,
      "B+": 7,
      B: 6,
      C: 5,
      F: 0,
      Ab: 0,
      AB: 0,
    }),
    passGrades: Object.freeze(["O", "A+", "A", "B+", "B", "C"]),
  }),
  R22: Object.freeze({
    regulation: "R22",
    grades: Object.freeze({
      O: 10,
      "A+": 9,
      A: 8,
      "B+": 7,
      B: 6,
      C: 5,
      F: 0,
      Ab: 0,
      AB: 0,
    }),
    passGrades: Object.freeze(["O", "A+", "A", "B+", "B", "C"]),
  }),
});

export function getGradePointMap(regulation) {
  return GRADE_POINT_MAPS[regulation] || GRADE_POINT_MAPS.R18;
}

export function normalizeGrade(grade) {
  if (grade == null) return null;
  const g = String(grade).trim();
  if (!g) return null;
  if (g.toUpperCase() === "AB") return "Ab";
  return g;
}

export function gradePointFor(grade, regulation = "R18") {
  const g = normalizeGrade(grade);
  if (!g) return null;
  const map = getGradePointMap(regulation);
  return Object.prototype.hasOwnProperty.call(map.grades, g) ? map.grades[g] : null;
}

export function isPassGrade(grade, regulation = "R18") {
  const g = normalizeGrade(grade);
  if (!g) return false;
  return getGradePointMap(regulation).passGrades.includes(g);
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function toCredits(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function bestAttemptPerSubject(attempts, regulation = "R18") {
  // attempts: [{subjectCode, credits, grade, attemptNumber, examType, ...}]
  const best = new Map();
  for (const attempt of attempts || []) {
    const code = String(attempt.subjectCode || "").trim();
    if (!code) continue;
    const gp = gradePointFor(attempt.grade, regulation);
    const current = best.get(code);
    if (!current) {
      best.set(code, attempt);
      continue;
    }
    const currentGp = gradePointFor(current.grade, regulation);
    // Prefer passing over fail/absent; then higher grade points; then later attempt.
    const currentPass = isPassGrade(current.grade, regulation) ? 1 : 0;
    const nextPass = isPassGrade(attempt.grade, regulation) ? 1 : 0;
    if (nextPass > currentPass) {
      best.set(code, attempt);
      continue;
    }
    if (nextPass === currentPass) {
      if ((gp ?? -1) > (currentGp ?? -1)) {
        best.set(code, attempt);
        continue;
      }
      if ((gp ?? -1) === (currentGp ?? -1) && (attempt.attemptNumber || 0) > (current.attemptNumber || 0)) {
        best.set(code, attempt);
      }
    }
  }
  return Array.from(best.values());
}

export function calculateSGPA(subjects, regulation = "R18") {
  const rows = (subjects || []).filter((s) => s && String(s.subjectCode || "").trim());
  if (rows.length === 0) {
    return { sgpa: null, creditsRegistered: 0, creditsEarned: 0, status: "unknown", method: "computed_best_attempt" };
  }

  let weighted = 0;
  let creditsRegistered = 0;
  let creditsEarned = 0;
  let hasIncomplete = false;
  let hasFail = false;

  for (const s of rows) {
    const credits = toCredits(s.credits);
    const gp = gradePointFor(s.grade, regulation);
    creditsRegistered += credits;
    if (gp == null) {
      hasIncomplete = true;
      continue;
    }
    weighted += credits * gp;
    if (isPassGrade(s.grade, regulation)) {
      creditsEarned += credits;
    } else {
      hasFail = true;
    }
  }

  if (creditsRegistered === 0 || hasIncomplete) {
    return {
      sgpa: null,
      creditsRegistered: round2(creditsRegistered),
      creditsEarned: round2(creditsEarned),
      status: hasFail ? "backlog" : "unknown",
      method: "computed_best_attempt",
    };
  }

  return {
    sgpa: round2(weighted / creditsRegistered),
    creditsRegistered: round2(creditsRegistered),
    creditsEarned: round2(creditsEarned),
    status: hasFail ? "backlog" : "pass",
    method: "computed_best_attempt",
  };
}

export function calculateCGPA(semesterResults, regulation = "R18") {
  const allBest = [];
  for (const sem of semesterResults || []) {
    const subjects = sem.subjects || sem.bestSubjects || sem.attempts || [];
    // If raw attempts were provided, pick best per subject within this semester.
    const normalized = (sem.subjects || sem.bestSubjects)
      ? subjects
      : bestAttemptPerSubject(subjects, regulation);
    for (const s of normalized) allBest.push({ ...s, semesterKey: sem.semesterKey });
  }
  // If we already normalized per-semester best attempts, this is idempotent; it also
  // safely collapses any duplicate subject codes across inputs.
  const best = bestAttemptPerSubject(allBest, regulation);
  if (best.length === 0) {
    return { cgpa: null, creditsRegistered: 0, creditsEarned: 0, method: "computed_best_attempt" };
  }
  let weighted = 0;
  let creditsRegistered = 0;
  let creditsEarned = 0;
  let hasIncomplete = false;
  for (const s of best) {
    const credits = toCredits(s.credits);
    const gp = gradePointFor(s.grade, regulation);
    creditsRegistered += credits;
    if (gp == null) {
      hasIncomplete = true;
      continue;
    }
    weighted += credits * gp;
    if (isPassGrade(s.grade, regulation)) creditsEarned += credits;
  }
  if (creditsRegistered === 0 || hasIncomplete) {
    return {
      cgpa: null,
      creditsRegistered: round2(creditsRegistered),
      creditsEarned: round2(creditsEarned),
      method: "computed_best_attempt",
    };
  }
  return {
    cgpa: round2(weighted / creditsRegistered),
    creditsRegistered: round2(creditsRegistered),
    creditsEarned: round2(creditsEarned),
    method: "computed_best_attempt",
  };
}

export function buildBacklogReport(semesterResults, regulation = "R18") {
  const semesters = [];
  let totalBacklogs = 0;

  for (const sem of semesterResults || []) {
    const attempts = sem.attempts || [];
    const bySubject = new Map();
    for (const a of attempts) {
      const code = String(a.subjectCode || "").trim();
      if (!code) continue;
      const list = bySubject.get(code) || [];
      list.push(a);
      bySubject.set(code, list);
    }
    const backlogSubjects = [];
    for (const [code, list] of bySubject.entries()) {
      const ordered = [...list].sort((a, b) => (a.attemptNumber || 0) - (b.attemptNumber || 0));
      const last = ordered[ordered.length - 1];
      const passed = ordered.some((x) => isPassGrade(x.grade, regulation));
      if (!passed) {
        backlogSubjects.push({
          subjectCode: code,
          subjectName: last.subjectName || code,
          credits: toCredits(last.credits),
          attempts: ordered.length,
          lastAttempt: {
            examType: last.examType || "unknown",
            grade: normalizeGrade(last.grade),
            totalMarks: last.totalMarks ?? null,
            result: isPassGrade(last.grade, regulation) ? "pass" : (String(last.grade).toUpperCase() === "AB" ? "absent" : "fail"),
          },
        });
      }
    }
    totalBacklogs += backlogSubjects.length;
    semesters.push({
      semesterKey: sem.semesterKey,
      semesterName: sem.semesterName,
      backlogCount: backlogSubjects.length,
      subjects: backlogSubjects,
    });
  }

  return { totalBacklogs, semesters };
}

export function buildCreditsReport(semesterResults, regulation = "R18", requiredCredits = null) {
  const bySemester = [];
  let earnedCredits = 0;
  for (const sem of semesterResults || []) {
    const best = bestAttemptPerSubject(sem.attempts || [], regulation);
    let semEarned = 0;
    for (const s of best) {
      if (isPassGrade(s.grade, regulation)) semEarned += toCredits(s.credits);
    }
    semEarned = round2(semEarned);
    earnedCredits += semEarned;
    bySemester.push({
      semesterKey: sem.semesterKey,
      semesterName: sem.semesterName,
      earnedCredits: semEarned,
      requiredCredits: sem.requiredCredits ?? null,
    });
  }
  earnedCredits = round2(earnedCredits);
  const required = typeof requiredCredits === "number" ? requiredCredits : null;
  const remainingCredits = required != null ? round2(Math.max(0, required - earnedCredits)) : null;
  const percentComplete = required ? round2((earnedCredits / required) * 100) : null;
  return {
    regulation,
    requiredCredits: required,
    earnedCredits,
    remainingCredits,
    percentComplete,
    bySemester,
    status: required == null ? "unknown" : remainingCredits === 0 ? "on_track" : "shortfall",
  };
}
