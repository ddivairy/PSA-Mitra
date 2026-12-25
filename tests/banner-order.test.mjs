import test from 'node:test';
import assert from 'node:assert/strict';
import { moveBanner } from '../lib/banner/order.mjs';

const tied = [{ id: 'a', sort_order: 0 }, { id: 'b', sort_order: 0 }, { id: 'c', sort_order: 0 }];
const apply = (rows, changes) => rows
  .map((row) => ({ ...row, ...changes.find((change) => change.id === row.id) }))
  .sort((x, y) => x.sort_order - y.sort_order).map((row) => row.id).join('');

test('banner dengan angka urutan sama tetap bisa digeser', () => {
  assert.equal(apply(tied, moveBanner(tied, 'b', 'up')), 'bac');
  assert.equal(apply(tied, moveBanner(tied, 'b', 'down')), 'acb');
});

test('banner di ujung daftar tidak berubah dan id asing ditolak', () => {
  assert.deepEqual(moveBanner(tied, 'a', 'up'), []);
  assert.deepEqual(moveBanner(tied, 'c', 'down'), []);
  assert.equal(moveBanner(tied, 'z', 'up'), null);
});
