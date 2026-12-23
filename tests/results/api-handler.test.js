import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../api/results/lookup.js';

function makeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(payload = '') { this.body = String(payload); },
  };
}

function makeReq({ method = 'POST', body = {}, headers = {} } = {}) {
  return { method, body, headers };
}

test('API handler GET returns safe mock meta (no hall ticket required)', async () => {
  const req = makeReq({ method: 'GET' });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.liveLookupEnabled, false);
  assert.equal(json.provider, 'mock');
  assert.ok(Array.isArray(json.availableDemoHallTickets));
});

test('API handler rejects non-POST methods except GET/OPTIONS', async () => {
  const req = makeReq({ method: 'PUT' });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 405);
  const json = JSON.parse(res.body);
  assert.equal(json.error.code, 'METHOD_NOT_ALLOWED');
});

test('API handler OPTIONS returns 204 with security/preflight headers', async () => {
  const req = makeReq({ method: 'OPTIONS' });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 204);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['access-control-allow-methods'], 'POST, OPTIONS');
  assert.equal(res.headers['access-control-allow-headers'], 'Content-Type');
  assert.equal(res.body, '');
  assert.equal(res.headers['content-type'], undefined);
});

test('API handler validates hall ticket input', async () => {
  const req = makeReq({ method: 'POST', body: { hallTicket: 'BAD!@#' } });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 400);
  const json = JSON.parse(res.body);
  assert.equal(json.status, 'invalid_input');
  assert.equal(json.error.code, 'HALL_TICKET_INVALID_FORMAT');
});

test('API handler returns 404 for unknown demo hall ticket', async () => {
  const req = makeReq({ method: 'POST', body: { hallTicket: 'DEMO00NONE00' } });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 404);
  const json = JSON.parse(res.body);
  assert.equal(json.status, 'not_found');
});

test('API handler returns normalized demo result for known hall ticket', async () => {
  const req = makeReq({ method: 'POST', body: { hallTicket: 'DEMO21CSE001' } });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.status, 'ok');
  assert.equal(json.source.isDemo, true);
  assert.match(json.source.disclaimer, /DEMONSTRATION DATA/);
  assert.equal(json.input.hallTicketMasked, 'DEMO21****01');
  assert.ok(json.summary.cgpa > 0);
  assert.ok(Array.isArray(json.semesters));
});

test('API handler does not echo raw hall ticket in response', async () => {
  const req = makeReq({ method: 'POST', body: { hallTicket: 'DEMO21CSE001' } });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.body.includes('DEMO21CSE001'), false);
  const json = JSON.parse(res.body);
  assert.equal(json.input.hallTicketMasked, 'DEMO21****01');
});
