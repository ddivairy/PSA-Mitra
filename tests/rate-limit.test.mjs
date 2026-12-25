import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkFormTiming,
  checkRateLimit,
  clientIpFromHeaders,
  normalizeRateKey,
  rateLimitResponse,
} from '../lib/rate-limit.mjs';

test('fixed window blocks after the limit and resets in the next window', () => {
  const scope = `limit-window-${Date.now()}`;
  const first = checkRateLimit(scope, 'user@example.com', { limit: 2, windowMs: 1000, now: 1000 });
  const second = checkRateLimit(scope, 'user@example.com', { limit: 2, windowMs: 1000, now: 1500 });
  const third = checkRateLimit(scope, 'user@example.com', { limit: 2, windowMs: 1000, now: 1800 });
  const next = checkRateLimit(scope, 'user@example.com', { limit: 2, windowMs: 1000, now: 2100 });
  assert.equal(first.allowed, true);
  assert.equal(second.allowed, true);
  assert.equal(third.allowed, false);
  assert.equal(next.allowed, true);
  assert.equal(third.remaining, 0);
  assert.ok(third.retryAfterSeconds >= 1);
});

test('rate limit keys are isolated by scope and normalized identity', () => {
  const stamp = Date.now();
  const a = checkRateLimit(`scope-a-${stamp}`, 'USER@Example.com', { limit: 1, windowMs: 60000, now: stamp });
  const b = checkRateLimit(`scope-b-${stamp}`, 'user@example.com', { limit: 1, windowMs: 60000, now: stamp });
  const repeat = checkRateLimit(`scope-a-${stamp}`, ' user@example.com ', { limit: 1, windowMs: 60000, now: stamp });
  assert.equal(a.allowed, true);
  assert.equal(b.allowed, true);
  assert.equal(repeat.allowed, false);
  assert.equal(normalizeRateKey('  Admin@PSA.ID  '), 'admin@psa.id');
});

test('client IP prefers forwarded values and strips mapped prefixes', () => {
  const headers = new Headers({
    'x-forwarded-for': '::ffff:203.0.113.8, 10.0.0.1',
    'x-real-ip': '198.51.100.4',
  });
  assert.equal(clientIpFromHeaders(headers), '203.0.113.8');
  assert.equal(clientIpFromHeaders(new Headers({ 'x-real-ip': '[2001:db8::9]' })), '2001:db8::9');
  assert.equal(clientIpFromHeaders(new Headers()), 'unknown');
});

test('form timing rejects honeypot, stale, fast, and missing submissions', () => {
  const now = 1_700_000_000_000;
  assert.equal(checkFormTiming('', String(now - 5000), { now }).ok, true);
  assert.equal(checkFormTiming('bot', String(now - 5000), { now }).ok, false);
  assert.equal(checkFormTiming('', String(now - 1000), { now }).ok, false);
  assert.equal(checkFormTiming('', String(now - 2 * 60 * 60 * 1000), { now }).ok, true);
  assert.equal(checkFormTiming('', String(now - 25 * 60 * 60 * 1000), { now }).ok, false);
  assert.equal(checkFormTiming('', '', { now }).ok, false);
  assert.equal(checkFormTiming('', String(now + 5000), { now }).ok, false);
});

test('rate limit response exposes retry-after without leaking details', async () => {
  const response = rateLimitResponse(checkRateLimit('response-test', 'key', { limit: 1, now: 1 }), { 'X-Test': '1' });
  assert.equal(response.status, 429);
  assert.match(response.headers.get('Retry-After'), /^\d+$/);
  assert.equal(response.headers.get('X-Test'), '1');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const body = await response.json();
  assert.deepEqual(Object.keys(body), ['error']);
});
