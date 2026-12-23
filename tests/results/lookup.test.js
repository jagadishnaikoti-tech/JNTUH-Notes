import test from 'node:test';
import assert from 'node:assert/strict';
import { validateHallTicket, lookupResults, getLookupMeta } from '../../src/lib/results/lookup.js';
import { lookupMockResult, listDemoHallTickets } from '../../src/lib/results/mockProvider.js';

test('validateHallTicket accepts valid alphanumeric hall ticket', () => {
  const r = validateHallTicket('demo21cse001');
  assert.equal(r.ok, true);
  assert.equal(r.hallTicket, 'DEMO21CSE001');
});

test('validateHallTicket rejects empty/invalid formats', () => {
  assert.equal(validateHallTicket('').ok, false);
  assert.equal(validateHallTicket('ABC').error.code, 'HALL_TICKET_INVALID_LENGTH');
  assert.equal(validateHallTicket('ABC-1234').error.code, 'HALL_TICKET_INVALID_FORMAT');
  assert.equal(validateHallTicket('TOOLONGHALLTICKET123').error.code, 'HALL_TICKET_INVALID_LENGTH');
});

test('lookupResults returns invalid_input for bad hall ticket', () => {
  const res = lookupResults({ hallTicket: 'BAD!@#' });
  assert.equal(res.status, 'invalid_input');
  assert.equal(res.error.code, 'HALL_TICKET_INVALID_FORMAT');
  assert.equal(res.source.isDemo, true);
  assert.match(res.source.disclaimer, /DEMONSTRATION DATA/);
});

test('lookupResults returns not_found for unknown demo hall ticket', () => {
  const res = lookupResults({ hallTicket: 'DEMO00NONE00' });
  assert.equal(res.status, 'not_found');
  assert.equal(res.error.code, 'RESULT_NOT_FOUND');
  assert.ok(Array.isArray(res.availableDemoHallTickets));
  assert.ok(res.availableDemoHallTickets.includes('DEMO21CSE001'));
});

test('mock provider returns normalized demo result contract', () => {
  const res = lookupMockResult('DEMO21CSE001', { requestId: 'test_req' });
  assert.equal(res.status, 'ok');
  assert.equal(res.source.provider, 'mock');
  assert.equal(res.source.isDemo, true);
  assert.match(res.source.disclaimer, /DEMONSTRATION DATA/);
  assert.equal(res.student.regulation, 'R18');
  assert.equal(res.input.hallTicketMasked, 'DEMO21****01');
  assert.ok(res.summary.cgpa > 0);
  assert.ok(Array.isArray(res.semesters));
  assert.ok(Array.isArray(res.attempts));
  assert.ok(res.backlogs.totalBacklogs >= 0);
  assert.ok(res.credits.earnedCredits > 0);
  assert.equal(res.meta.calculation.method, 'computed_best_attempt');
});

test('mock provider includes backlog/attempt cases (supplementary clear) for DEMO21CSE001', () => {
  const res = lookupMockResult('DEMO21CSE001', { requestId: 'test_req' });
  const osAttempts = res.attempts.filter((a) => a.subjectCode === 'CSE303');
  assert.equal(osAttempts.length, 2);
  assert.ok(osAttempts.some((a) => a.examType === 'supplementary' && a.result === 'pass'));
  // cleared backlog should not count as active backlog
  const backlogCodes = res.backlogs.semesters.flatMap((s) => s.subjects.map((x) => x.subjectCode));
  assert.ok(!backlogCodes.includes('CSE303'));
});

test('mock provider exposes active backlog case for DEMO22ECE007', () => {
  const res = lookupMockResult('DEMO22ECE007', { requestId: 'test_req' });
  assert.equal(res.student.regulation, 'R22');
  assert.ok(res.backlogs.totalBacklogs >= 1);
  const backlogCodes = res.backlogs.semesters.flatMap((s) => s.subjects.map((x) => x.subjectCode));
  assert.ok(backlogCodes.includes('ECE203'));
});

test('getLookupMeta is safe and mock-only', () => {
  const meta = getLookupMeta();
  assert.equal(meta.liveLookupEnabled, false);
  assert.equal(meta.provider, 'mock');
  assert.ok(listDemoHallTickets().length >= 2);
  assert.ok(meta.availableDemoHallTickets.includes('DEMO21CSE001'));
});

test('mock provider propagates fixture semester requiredCredits for DEMO21CSE001', () => {
  const res = lookupMockResult('DEMO21CSE001', { requestId: 'test_req' });
  assert.deepEqual(res.semesters.map((s) => s.requiredCredits), [18, 18, 21, 21]);
  assert.deepEqual(res.credits.bySemester.map((s) => s.requiredCredits), [18, 18, 21, 21]);
  // Existing calculations must remain unchanged.
  assert.equal(res.credits.requiredCredits, 160);
  assert.equal(res.credits.earnedCredits, 78);
  assert.equal(res.summary.cgpa, 8.26);
  assert.equal(res.backlogs.totalBacklogs, 0);
});

test('mock provider propagates fixture semester requiredCredits for DEMO22ECE007', () => {
  const res = lookupMockResult('DEMO22ECE007', { requestId: 'test_req' });
  assert.deepEqual(res.semesters.map((s) => s.requiredCredits), [20, 20]);
  assert.deepEqual(res.credits.bySemester.map((s) => s.requiredCredits), [20, 20]);
  // Existing calculations must remain unchanged.
  assert.equal(res.credits.requiredCredits, 160);
  assert.equal(res.credits.earnedCredits, 37);
  assert.equal(res.summary.cgpa, 7.63);
  assert.equal(res.backlogs.totalBacklogs, 1);
});
