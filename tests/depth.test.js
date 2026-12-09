import test from 'node:test';
import assert from 'node:assert/strict';
import { blockOpen, inSequence, step, sequence } from '../app/depth.js';

const pages = [{ layer: 'core' }, { layer: 'example' }, {}, { layer: 'rigor' }, { layer: 'core' }];
const flat = pages.map((page, i) => ({ page, i }));

test('blocks open by layer and depth', () => {
  assert.equal(blockOpen('rigor', 'study'), false);
  assert.equal(blockOpen('example', 'study'), true);
  assert.equal(blockOpen('example', 'skim'), false);
  assert.equal(blockOpen(undefined, 'skim'), true);
  assert.equal(blockOpen('rigor', 'rigor'), true);
});

test('skim walks only core pages; study and rigor walk all', () => {
  assert.deepEqual(sequence(flat, 'skim'), [0, 2, 4]);
  assert.deepEqual(sequence(flat, 'study'), [0, 1, 2, 3, 4]);
  assert.equal(inSequence({ layer: 'example' }, 'skim'), false);
});

test('stepping from a page outside the sequence still reaches its neighbours', () => {
  assert.equal(step(flat, 1, 1, 'skim'), 2);
  assert.equal(step(flat, 1, -1, 'skim'), 0);
  assert.equal(step(flat, 4, 1, 'skim'), -1);
});
