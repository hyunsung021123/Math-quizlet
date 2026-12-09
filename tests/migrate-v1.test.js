import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateChapter } from '../shared/migrate-v1.js';
import { validateUnit } from '../shared/schema.js';

const v1 = {
  chapter_info: { title: '2. Matching', source: 'Diestel', overall_goal: '목표 $G$' },
  learning_flow: [
    {
      section_title: '2.1 Bipartite',
      step1_big_picture: { context: '맥락', hidden_intuition: '직관' },
      step2_rigorous_logic: [
        { type: 'Definition', name: '정의 2.1.1 (matching)', formal_statement: '진술', idea_behind_proof: '', proof_steps: [] },
        { type: 'Theorem', name: '정리 2.1.2 (König 1931)', formal_statement: '정리 진술', idea_behind_proof: '아이디어',
          proof_steps: ['단계 1', '단계 2'] },
      ],
      step3_checkpoint: [
        { type: 'checkpoint', problem: '문제', hint: '힌트', solution: '풀이' },
        { type: 'ox', question: 'OX?', answer: 'O', explanation: '설명' },
        { type: 'conceptual', question: '왜?', hint: 'h', answer: 'a' },
      ],
    },
  ],
};

test('V1 chapter → mq@2 unit without losing any text', () => {
  const { unit } = migrateChapter(v1, { sourceId: 'diestel', unitId: 'ch2', topicId: 'graph_theory_ch2', chapterNo: 2, used: new Set() });
  assert.equal(unit.id, 'ch2');
  assert.equal(unit.origin.kind, 'v1-migrated');
  const all = JSON.stringify(unit);
  for (const s of ['맥락', '직관', '진술', '정리 진술', '아이디어', '단계 1', '단계 2', '문제', '힌트', '풀이', 'OX?', '설명', '왜?']) {
    assert.ok(all.includes(s), `missing: ${s}`);
  }
  assert.equal(unit.entities.length, 2);
  const thm = unit.entities.find(e => e.kind === 'theorem');
  assert.deepEqual(thm.proof.steps.map(s => s.id), ['s1', 's2']);
});

test('migrated pages keep the V1 card key for ink/progress migration', () => {
  const { unit } = migrateChapter(v1, { sourceId: 'diestel', unitId: 'ch2', chapterNo: 2, used: new Set() });
  const keys = unit.parts.flatMap(p => p.pages).map(pg => pg.legacy && pg.legacy.key);
  assert.equal(keys[0], 'sec0:1');            // section 0 starts after the cover card
  assert.ok(keys.every(Boolean));
  assert.equal(new Set(keys).size, keys.length);
});

test('migrated unit validates without errors', () => {
  const { unit } = migrateChapter(v1, { sourceId: 'diestel', unitId: 'ch2', chapterNo: 2, used: new Set() });
  const errors = validateUnit(unit).filter(i => i.level === 'error');
  assert.deepEqual(errors, []);
});
