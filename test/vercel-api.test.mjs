import test from 'node:test';
import assert from 'node:assert/strict';
import healthHandler from '../api/health.mjs';
import ratesHandler from '../api/rates.mjs';

function makeResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test('Vercel health function exposes health payload and security headers', () => {
  const req = { method: 'GET' };
  const res = makeResponse();
  healthHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.app, 'Paycal');
  assert.equal(res.body.status, 'ok');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.match(res.headers['content-security-policy'], /api\.frankfurter\.dev/);
});

test('Vercel health function rejects non-GET methods', () => {
  const res = makeResponse();
  healthHandler({ method: 'POST' }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.body.error, 'Method not allowed.');
});

test('Vercel rates function rejects non-GET methods before fetching', async () => {
  const res = makeResponse();
  await ratesHandler({ method: 'POST' }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.body.error, 'Method not allowed.');
});
