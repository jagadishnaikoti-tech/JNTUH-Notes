// Mock results provider (server-side only). FICTIONAL DEMONSTRATION DATA.
// No live JNTUH requests. No real student data.

import {
  buildBacklogReport,
  buildCreditsReport,
  bestAttemptPerSubject,
  calculateCGPA,
  calculateSGPA,
  isPassGrade,
  normalizeGrade,
} from "./calculate.js";
import { DEMO_DISCLAIMER, OFFICIAL_RESULTS_PORTAL, makeResponseBase } from "./schema.js";

const DEMO_RECORDS = {
  "DEMO21CSE001": {
    student: {
      name: "DEMO STUDENT A",
      rollNumberMasked: "DEMO21****01",
      collegeCode: "DEMO",
      collegeName: "DEMO ENGINEERING COLLEGE (FICTIONAL)",
      regulation: "R18",
      degree: "B.Tech",
      branch: "Computer Science and Engineering",
    },
    requiredCredits: 160,
    semesters: [
      {
        semesterKey: "1-1",
        semesterName: "I Year I Semester",
        year: 1,
        semester: 1,
        requiredCredits: 18,
        attempts: [
          mk("1-1", "MAT101", "Mathematics I", 4, "O", 92, "regular", 1),
          mk("1-1", "PHY102", "Engineering Physics", 4, "A+", 86, "regular", 1),
          mk("1-1", "CSE103", "Programming for Problem Solving", 3, "A", 78, "regular", 1),
          mk("1-1", "ENG104", "English", 2, "A+", 88, "regular", 1),
          mk("1-1", "CSE105", "Programming Lab", 1.5, "O", 95, "regular", 1),
          mk("1-1", "PHY106", "Physics Lab", 1.5, "A", 82, "regular", 1),
          mk("1-1", "MEC107", "Engineering Workshop", 2, "A+", 90, "regular", 1),
        ],
      },
      {
        semesterKey: "1-2",
        semesterName: "I Year II Semester",
        year: 1,
        semester: 2,
        requiredCredits: 18,
        attempts: [
          mk("1-2", "MAT201", "Mathematics II", 4, "A", 81, "regular", 1),
          mk("1-2", "CHE202", "Engineering Chemistry", 4, "B+", 72, "regular", 1),
          mk("1-2", "EEE203", "Basic Electrical Engineering", 3, "B", 67, "regular", 1),
          mk("1-2", "CSE204", "Data Structures", 3, "A+", 87, "regular", 1),
          mk("1-2", "CHE205", "Chemistry Lab", 1.5, "A", 80, "regular", 1),
          mk("1-2", "EEE206", "BEE Lab", 1, "A+", 89, "regular", 1),
          mk("1-2", "CSE207", "Data Structures Lab", 1.5, "O", 94, "regular", 1),
        ],
      },
      {
        semesterKey: "2-1",
        semesterName: "II Year I Semester",
        year: 2,
        semester: 1,
        requiredCredits: 21,
        attempts: [
          mk("2-1", "CSE301", "Discrete Mathematics", 3, "A", 79, "regular", 1),
          mk("2-1", "CSE302", "Computer Organization", 3, "B+", 74, "regular", 1),
          mk("2-1", "CSE303", "Operating Systems", 3, "F", 22, "regular", 1),
          mk("2-1", "CSE303", "Operating Systems", 3, "B", 64, "supplementary", 2),
          mk("2-1", "CSE304", "Database Management Systems", 4, "A+", 85, "regular", 1),
          mk("2-1", "CSE305", "Java Programming", 3, "A", 80, "regular", 1),
          mk("2-1", "CSE306", "OS Lab", 1.5, "A+", 90, "regular", 1),
          mk("2-1", "CSE307", "DBMS Lab", 1.5, "O", 96, "regular", 1),
          mk("2-1", "CSE308", "Java Lab", 1, "A+", 88, "regular", 1),
          mk("2-1", "CSE309", "Gender Sensitization Lab", 1, "A", 83, "regular", 1),
        ],
      },
      {
        semesterKey: "2-2",
        semesterName: "II Year II Semester",
        year: 2,
        semester: 2,
        requiredCredits: 21,
        attempts: [
          mk("2-2", "CSE401", "Probability & Statistics", 3, "B+", 73, "regular", 1),
          mk("2-2", "CSE402", "Software Engineering", 3, "A", 79, "regular", 1),
          mk("2-2", "CSE403", "Computer Networks", 3, "Ab", 0, "regular", 1),
          mk("2-2", "CSE403", "Computer Networks", 3, "B+", 71, "supplementary", 2),
          mk("2-2", "CSE404", "Design and Analysis of Algorithms", 4, "A+", 86, "regular", 1),
          mk("2-2", "CSE405", "Web Technologies", 3, "A", 81, "regular", 1),
          mk("2-2", "CSE406", "CN Lab", 1.5, "A+", 89, "regular", 1),
          mk("2-2", "CSE407", "DAA Lab", 1.5, "O", 93, "regular", 1),
          mk("2-2", "CSE408", "Web Technologies Lab", 1, "A+", 91, "regular", 1),
          mk("2-2", "CSE409", "Constitution of India", 1, "A", 84, "regular", 1),
        ],
      },
    ],
  },
  "DEMO22ECE007": {
    student: {
      name: "DEMO STUDENT B",
      rollNumberMasked: "DEMO22****07",
      collegeCode: "DEMO",
      collegeName: "DEMO INSTITUTE OF TECHNOLOGY (FICTIONAL)",
      regulation: "R22",
      degree: "B.Tech",
      branch: "Electronics and Communication Engineering",
    },
    requiredCredits: 160,
    semesters: [
      {
        semesterKey: "1-1",
        semesterName: "I Year I Semester",
        year: 1,
        semester: 1,
        requiredCredits: 20,
        attempts: [
          mk("1-1", "MAT101", "Matrices and Calculus", 4, "A+", 87, "regular", 1),
          mk("1-1", "PHY102", "Applied Physics", 4, "A", 80, "regular", 1),
          mk("1-1", "ECE103", "C Programming", 3, "O", 93, "regular", 1),
          mk("1-1", "ENG104", "English for Skill Enhancement", 2, "A", 82, "regular", 1),
          mk("1-1", "ECE105", "Engineering Workshop", 2.5, "A+", 88, "regular", 1),
          mk("1-1", "ECE106", "C Programming Lab", 2, "O", 95, "regular", 1),
          mk("1-1", "PHY107", "Physics Lab", 2.5, "A+", 89, "regular", 1),
        ],
      },
      {
        semesterKey: "1-2",
        semesterName: "I Year II Semester",
        year: 1,
        semester: 2,
        requiredCredits: 20,
        attempts: [
          mk("1-2", "MAT201", "Ordinary Differential Equations", 4, "A", 79, "regular", 1),
          mk("1-2", "CHE202", "Engineering Chemistry", 4, "B+", 74, "regular", 1),
          mk("1-2", "ECE203", "Electronic Devices and Circuits", 3, "F", 18, "regular", 1),
          mk("1-2", "ECE203", "Electronic Devices and Circuits", 3, "F", 24, "supplementary", 2),
          mk("1-2", "ECE204", "Network Analysis", 3, "B", 66, "regular", 1),
          mk("1-2", "ECE205", "Python Programming Lab", 2, "A+", 90, "regular", 1),
          mk("1-2", "CHE206", "Chemistry Lab", 2, "A", 81, "regular", 1),
          mk("1-2", "ECE207", "EDC Lab", 2, "B+", 75, "regular", 1),
        ],
      },
    ],
  },
};

function mk(semesterKey, subjectCode, subjectName, credits, grade, totalMarks, examType, attemptNumber) {
  return {
    semesterKey,
    subjectCode,
    subjectName,
    credits,
    grade,
    totalMarks,
    examType,
    attemptNumber,
  };
}

function normalizeHallTicket(input) {
  return String(input || "").trim().toUpperCase();
}

function buildSemester(sem, regulation) {
  const attempts = (sem.attempts || []).map((a, idx) => {
    const normalizedGrade = normalizeGrade(a.grade);
    const pass = isPassGrade(normalizedGrade, regulation);
    return {
      semesterKey: sem.semesterKey,
      examId: `${sem.semesterKey}-${a.examType}-${a.attemptNumber}-${idx + 1}`,
      examCode: `DEMO-${sem.semesterKey}-${a.examType.toUpperCase()}-${a.attemptNumber}`,
      examType: a.examType,
      attemptNumber: a.attemptNumber,
      result: pass ? "pass" : (String(normalizedGrade).toUpperCase() === "AB" ? "absent" : "fail"),
      subjectCode: a.subjectCode,
      subjectName: a.subjectName,
      credits: a.credits,
      grade: normalizedGrade,
      totalMarks: a.totalMarks ?? null,
      internalMarks: a.totalMarks == null ? null : Math.min(30, Math.round(a.totalMarks * 0.3)),
      externalMarks: a.totalMarks == null ? null : Math.max(0, a.totalMarks - Math.min(30, Math.round(a.totalMarks * 0.3))),
    };
  });

  // Group attempts into exam blocks for UI (by examType+attemptNumber)
  const examGroups = new Map();
  for (const a of attempts) {
    const key = `${a.examType}::${a.attemptNumber}`;
    const existing = examGroups.get(key) || {
      examId: a.examId,
      examCode: a.examCode,
      examType: a.examType,
      attempt: a.attemptNumber,
      resultStatus: "pass",
      subjects: [],
    };
    existing.subjects.push({
      subjectCode: a.subjectCode,
      subjectName: a.subjectName,
      credits: a.credits,
      grade: a.grade,
      totalMarks: a.totalMarks,
      internalMarks: a.internalMarks,
      externalMarks: a.externalMarks,
      result: a.result,
      attemptType: a.examType,
      attemptNumber: a.attemptNumber,
    });
    examGroups.get(key);
    examGroups.set(key, existing);
  }
  const exams = Array.from(examGroups.values()).map((exam) => {
    const sgpa = calculateSGPA(exam.subjects, regulation);
    return {
      ...exam,
      resultStatus: exam.subjects.every((s) => s.result === "pass") ? "pass" : "fail",
      sgpa: sgpa.sgpa,
      creditsEarned: sgpa.creditsEarned,
    };
  }).sort((a, b) => a.attempt - b.attempt || String(a.examType).localeCompare(String(b.examType)));

  const bestSubjects = bestAttemptPerSubject(attempts, regulation);
  const sgpa = calculateSGPA(bestSubjects, regulation);

  return {
    semesterKey: sem.semesterKey,
    semesterName: sem.semesterName,
    year: sem.year,
    semester: sem.semester,
    exams,
    attempts, // flat for calculations/reports
    bestSubjects,
    semesterStatus: sgpa.status,
    sgpa: sgpa.sgpa,
    creditsEarned: sgpa.creditsEarned,
    creditsRegistered: sgpa.creditsRegistered,
    requiredCredits: sem.requiredCredits ?? null,
    backlogs: bestSubjects.filter((s) => !isPassGrade(s.grade, regulation)).length,
  };
}

export function lookupMockResult(hallTicketInput, { requestId = "demo-request" } = {}) {
  const hallTicket = normalizeHallTicket(hallTicketInput);
  const base = makeResponseBase({ status: "not_found", requestId, hallTicket, mode: "mock" });
  const record = DEMO_RECORDS[hallTicket];

  if (!record) {
    return {
      ...base,
      status: "not_found",
      warnings: [
        "No mock record found for this hall ticket. Use a demo hall ticket shown on this page.",
      ],
      error: {
        code: "RESULT_NOT_FOUND",
        message: "No demonstration result found for the entered hall ticket.",
      },
      availableDemoHallTickets: Object.keys(DEMO_RECORDS),
    };
  }

  const regulation = record.student.regulation || "R18";
  const semesters = record.semesters.map((s) => buildSemester(s, regulation));
  const attempts = semesters.flatMap((sem) =>
    sem.attempts.map((a) => ({
      semesterKey: sem.semesterKey,
      examCode: a.examCode,
      examType: a.examType,
      subjectCode: a.subjectCode,
      subjectName: a.subjectName,
      attemptNumber: a.attemptNumber,
      grade: a.grade,
      totalMarks: a.totalMarks,
      credits: a.credits,
      result: a.result,
      sourceExamId: a.examId,
    }))
  );

  const cgpa = calculateCGPA(semesters, regulation);
  const backlogs = buildBacklogReport(semesters, regulation);
  const credits = buildCreditsReport(semesters, regulation, record.requiredCredits);
  const totalSubjects = semesters.reduce((n, s) => n + (s.bestSubjects?.length || 0), 0);
  const passedSubjects = semesters.reduce(
    (n, s) => n + (s.bestSubjects || []).filter((x) => isPassGrade(x.grade, regulation)).length,
    0
  );

  return {
    ...base,
    status: "ok",
    input: {
      hallTicketMasked: record.student.rollNumberMasked,
      degreeHint: record.student.degree,
    },
    student: record.student,
    summary: {
      overallStatus: backlogs.totalBacklogs > 0 ? "fail" : "pass",
      totalSemestersAvailable: semesters.length,
      totalSubjects,
      passedSubjects,
      backlogCount: backlogs.totalBacklogs,
      creditsEarned: credits.earnedCredits,
      creditsRequired: credits.requiredCredits,
      cgpa: cgpa.cgpa,
      cgpaMethod: cgpa.method,
    },
    semesters: semesters.map(({ attempts: _a, bestSubjects: _b, ...rest }) => rest),
    attempts,
    backlogs,
    credits,
    warnings: [
      "DEMONSTRATION DATA ONLY. This is fictional mock data, not a real JNTUH result.",
    ],
    meta: {
      regulation,
      calculation: {
        method: "computed_best_attempt",
        gradePointMapVersion: regulation,
        assumptions: [
          "Best passing attempt per subject is used for SGPA/CGPA and earned credits.",
          "SGPA is computed as weighted grade points by subject credits for the semester's best attempts.",
          "CGPA is computed across best attempts of all subjects found in available semesters.",
          "This is a demo calculation and may differ from official university rules.",
        ],
      },
    },
  };
}

export function listDemoHallTickets() {
  return Object.keys(DEMO_RECORDS);
}
