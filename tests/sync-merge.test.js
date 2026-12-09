import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeState, mergeInk, mergeByT, differs } from '../shared/sync-merge.js';

test('two devices keep each other\'s checks (V1 lost one side)', () => {
  const phone = { progress: { 'a/ch1/p1': { t: 10, ok: true } }, updatedAt: '2026-12-01T00:00:00Z' };
  const laptop = { progress: { 'a/ch1/p2': { t: 20, flag: true } }, updatedAt: '2026-12-02T00:00:00Z' };
  const m = mergeState(phone, laptop);
  assert.equal(m.progress['a/ch1/p1'].ok, true);
  assert.equal(m.progress['a/ch1/p2'].flag, true);
  assert.equal(m.updatedAt, '2026-12-02T00:00:00.000Z');
});

test('the newer change to the same page wins, in either order', () => {
  const a = { progress: { k: { t: 5, ok: true } } };
  const b = { progress: { k: { t: 9, ok: false } } };
  assert.equal(mergeState(a, b).progress.k.ok, false);
  assert.equal(mergeState(b, a).progress.k.ok, false);
});

test('deleted supplements stay deleted (tombstones propagate)', () => {
  const a = { supplements: { k: { s1: { t: 1, md: 'x' } } } };
  const b = { supplements: { k: { s1: { t: 2, deleted: true } } } };
  assert.equal(mergeState(a, b).supplements.k.s1.deleted, true);
  assert.equal(mergeState(b, a).supplements.k.s1.deleted, true);
});

test('lastPos: newest wins', () => {
  const m = mergeState({ lastPos: { t: 1, page: 'old' } }, { lastPos: { t: 2, page: 'new' } });
  assert.equal(m.lastPos.page, 'new');
});

test('ink merges per page', () => {
  const m = mergeInk({ pages: { p1: { t: 1, strokes: [1] } } }, { pages: { p2: { t: 1, strokes: [2] } } });
  assert.deepEqual(Object.keys(m.pages).sort(), ['p1', 'p2']);
});

test('merge is idempotent', () => {
  const a = { progress: { x: { t: 1, ok: true } }, supplements: {}, lastPos: null, updatedAt: '2026-12-01T00:00:00Z' };
  const once = mergeState(a, a);
  assert.ok(!differs(once, mergeState(once, once)));
  assert.deepEqual(mergeByT({}, {}), {});
});
