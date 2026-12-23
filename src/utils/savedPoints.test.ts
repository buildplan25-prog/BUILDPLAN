import test from 'node:test';
import assert from 'node:assert/strict';
import { advancePointCheckpoint } from './savedPoints';

test('earned points survive removed records and repeated toggles', () => {
  const first = advancePointCheckpoint(null, { a: 20, b: 2 });
  const removed = advancePointCheckpoint(first, {});
  const repeated = advancePointCheckpoint(removed, { a: 20, b: 2 });
  assert.equal(removed.total, 22);
  assert.equal(repeated.total, 22);
  assert.equal(advancePointCheckpoint(repeated, { c: 2 }).total, 24);
});

test('a cloud total restores progress and new events still count', () => {
  const restored = advancePointCheckpoint(null, { a: 20 }, 100);
  assert.equal(restored.total, 100);
  assert.equal(advancePointCheckpoint(restored, { a: 20, b: 2 }).total, 102);
  assert.equal(advancePointCheckpoint(restored, { a: 20 }, 50).total, 100);
});
