import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNotificationIds } from '../lib/admin/notifications.mjs';

test('parseNotificationIds menerima daftar id valid', () => {
  const result = parseNotificationIds({ ids: ['n-1', 'n-2'] });
  assert.deepEqual(result, { ok: true, ids: ['n-1', 'n-2'] });
});

test('parseNotificationIds menolak payload kosong atau tidak valid', () => {
  assert.equal(parseNotificationIds({ ids: [] }).ok, false);
  assert.equal(parseNotificationIds({ ids: [123] }).ok, false);
  assert.equal(parseNotificationIds({}).ok, false);
});

test('parseNotificationIds membatasi jumlah id', () => {
  const ids = Array.from({ length: 201 }, (_, i) => `n-${i}`);
  assert.equal(parseNotificationIds({ ids }).ok, false);
});
