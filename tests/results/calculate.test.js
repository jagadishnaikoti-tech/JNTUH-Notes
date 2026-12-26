import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSGPA,
  calculateCGPA,
  buildBacklogReport,
  buildCreditsReport,
  bestAttemptPerSubject,
  gradePointFor,
} from '../../src/lib/results/calculate.js';

test('gradePointFor maps R18 grades deterministically', () => {
  assert.equal(gradePointFor('O', 'R18'), 10);
  assert.equal(gradePointFor('A+', 'R18'), 9);
  assert.equal(gradePointFor('B', 'R18'), 6);
  assert.equal(gradePointFor('F', 'R18'), 0);
  assert.equal(gradePointFor('Ab', 'R18'), 0);
  assert.equal(gradePointFor('AB', 'R18'), 0);
  assert.equal(gradePointFor('Z', 'R18'), null);
});

test('calculateSGPA computes weighted SGPA for passing semester', () => {
  const result = calculateSGPA([
    { subjectCode: 'M1', credits: 4, grade: 'O' },
    { subjectCode: 'P1', credits: 4, grade: 'A+' },
    { subjectCode: 'C1', credits: 3, grade: 'A' },
  ], 'R18');
  // (4*10 + 4*9 + 3*8) / 11 = 100/11 = 9.09
  assert.equal(result.sgpa, 9.09);
  assert.equal(result.creditsRegistered, 11);
  assert.equal(result.creditsEarned, 11);
  assert.equal(result.status, 'pass');
});

test('calculateSGPA marks backlog when a subject fails', () => {
  const result = calculateSGPA([
    { subjectCode: 'M1', credits: 4, grade: 'A' },
    { subjectCode: 'OS', credits: 3, grade: 'F' },
  ], 'R18');
  // (4*8 + 3*0)/7 = 4.57
  assert.equal(result.sgpa, 4.57);
  assert.equal(result.creditsEarned, 4);
  assert.equal(result.status, 'backlog');
});

test('bestAttemptPerSubject prefers passing attempt over fail', () => {
  const best = bestAttemptPerSubject([
    { subjectCode: 'OS', credits: 3, grade: 'F', attemptNumber: 1, examType: 'regular' },
    { subjectCode: 'OS', credits: 3, grade: 'B', attemptNumber: 2, examType: 'supplementary' },
    { subjectCode: 'DBMS', credits: 4, grade: 'A', attemptNumber: 1, examType: 'regular' },
  ], 'R18');
  const os = best.find((s) => s.subjectCode === 'OS');
  assert.equal(os.grade, 'B');
  assert.equal(os.attemptNumber, 2);
  assert.equal(best.length, 2);
});

test('calculateCGPA uses best attempts across semesters', () => {
  const semesters = [
    {
      semesterKey: '2-1',
      attempts: [
        { subjectCode: 'OS', credits: 3, grade: 'F', attemptNumber: 1 },
        { subjectCode: 'OS', credits: 3, grade: 'B', attemptNumber: 2 },
        { subjectCode: 'DBMS', credits: 4, grade: 'A+', attemptNumber: 1 },
      ],
    },
    {
      semesterKey: '2-2',
      attempts: [
        { subjectCode: 'CN', credits: 3, grade: 'A', attemptNumber: 1 },
      ],
    },
  ];
  const cgpa = calculateCGPA(semesters, 'R18');
  // OS best B(6)*3=18, DBMS A+(9)*4=36, CN A(8)*3=24 => 78/10 = 7.8
  assert.equal(cgpa.cgpa, 7.8);
  assert.equal(cgpa.creditsEarned, 10);
  assert.equal(cgpa.creditsRegistered, 10);
});

test('buildBacklogReport identifies active backlog and clears passed supplementary', () => {
  const report = buildBacklogReport([
    {
      semesterKey: '2-1',
      semesterName: 'II Year I Semester',
      attempts: [
        { subjectCode: 'OS', subjectName: 'Operating Systems', credits: 3, grade: 'F', attemptNumber: 1, examType: 'regular' },
        { subjectCode: 'OS', subjectName: 'Operating Systems', credits: 3, grade: 'B', attemptNumber: 2, examType: 'supplementary' },
        { subjectCode: 'DBMS', subjectName: 'DBMS', credits: 4, grade: 'A', attemptNumber: 1, examType: 'regular' },
      ],
    },
    {
      semesterKey: '1-2',
      semesterName: 'I Year II Semester',
      attempts: [
        { subjectCode: 'EDC', subjectName: 'EDC', credits: 3, grade: 'F', attemptNumber: 1, examType: 'regular' },
        { subjectCode: 'EDC', subjectName: 'EDC', credits: 3, grade: 'F', attemptNumber: 2, examType: 'supplementary' },
      ],
    },
  ], 'R18');

  assert.equal(report.totalBacklogs, 1);
  const sem12 = report.semesters.find((s) => s.semesterKey === '1-2');
  assert.equal(sem12.backlogCount, 1);
  assert.equal(sem12.subjects[0].subjectCode, 'EDC');
  const sem21 = report.semesters.find((s) => s.semesterKey === '2-1');
  assert.equal(sem21.backlogCount, 0);
});

test('buildCreditsReport sums earned credits and remaining', () => {
  const credits = buildCreditsReport([
    {
      semesterKey: '1-1',
      semesterName: 'I Year I Semester',
      attempts: [
        { subjectCode: 'M1', credits: 4, grade: 'A', attemptNumber: 1 },
        { subjectCode: 'PHY', credits: 3, grade: 'F', attemptNumber: 1 },
      ],
    },
    {
      semesterKey: '1-2',
      semesterName: 'I Year II Semester',
      attempts: [
        { subjectCode: 'M2', credits: 4, grade: 'B+', attemptNumber: 1 },
      ],
    },
  ], 'R18', 160);

  assert.equal(credits.earnedCredits, 8);
  assert.equal(credits.requiredCredits, 160);
  assert.equal(credits.remainingCredits, 152);
  assert.equal(credits.status, 'shortfall');
  assert.equal(credits.bySemester[0].earnedCredits, 4);
  assert.equal(credits.bySemester[0].requiredCredits, null);
  assert.equal(credits.bySemester[1].requiredCredits, null);
});

test('E6-002: malformed numeric credit strings do not silently become zero', () => {
  const result = calculateSGPA([
    { subjectCode: 'A', credits: '3', grade: 'A' }, // legitimate numeric string
    { subjectCode: 'B', credits: 'bad', grade: 'B' }, // malformed
  ], 'R18');
  assert.equal(result.sgpa, null);
  assert.equal(result.status, 'unknown');
});

test('E6-002: legitimate numeric values are preserved', () => {
  const result = calculateSGPA([
    { subjectCode: 'A', credits: 4, grade: 'A' },
    { subjectCode: 'B', credits: '3', grade: 'B+' },
  ], 'R18');
  // (4*8 + 3*7) / 7 = 53/7 = 7.57
  assert.equal(result.sgpa, 7.57);
  assert.equal(result.creditsRegistered, 7);
  assert.equal(result.creditsEarned, 7);
  assert.equal(result.status, 'pass');
});

test('E6-002: credits report returns safe unknown for invalid credit data', () => {
  const credits = buildCreditsReport([
    {
      semesterKey: '1-1',
      semesterName: 'I Year I Semester',
      attempts: [
        { subjectCode: 'M1', credits: 'bad', grade: 'A', attemptNumber: 1 },
      ],
    },
  ], 'R18', 160);
  assert.equal(credits.earnedCredits, null);
  assert.equal(credits.remainingCredits, null);
  assert.equal(credits.percentComplete, null);
  assert.equal(credits.status, 'unknown');
  assert.equal(credits.bySemester[0].earnedCredits, null);
});
