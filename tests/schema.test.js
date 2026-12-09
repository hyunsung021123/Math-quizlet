import test from 'node:test';
import assert from 'node:assert/strict';
import { validateUnit, summarize, buildIndex, pageWeight, SCHEMA } from '../shared/schema.js';

const unit = () => ({
  schema: SCHEMA.unit, id: 'ch1', source: 'demo', title: '1장', summary: '요약',
  origin: { kind: 'v2', createdAt: '2026-12-09' },
  entities: [
    { id: 'def-1.1', kind: 'definition', label: '정의 1.1', name: '매칭', statement: '변들의 집합 $M$이 …', source: { loc: '1.1' } },
    { id: 'thm-1.2', kind: 'theorem', label: '정리 1.2', statement: '[[def-1.1]]에 대하여 …',
      proof: { steps: [{ id: 's1', md: '첫 단계' }, { id: 's2', md: '둘째 단계' }] } },
  ],
  parts: [{
    id: 'pt-1', title: '매칭', pages: [
      { id: 'p-why', title: '왜 매칭인가', goal: '동기', takeaway: '핵심', blocks: [
        { type: 'text', id: 'b1', md: '예를 들어 $K_4$에서 …' },
        { type: 'statement', id: 'b2', ref: 'def-1.1' },
      ] },
      { id: 'p-thm', title: '정리 1.2', goal: '증명의 아이디어', takeaway: '교대 경로', blocks: [
        { type: 'statement', id: 'b1', ref: 'thm-1.2' },
        { type: 'proof', id: 'b2', ref: 'thm-1.2', layer: 'rigor' },
        { type: 'figure', id: 'b3', explains: '증가 경로를 뒤집으면 매칭이 1 커진다', viz: { kind: 'formula', parts: ['x+1'] } },
      ] },
    ],
  }],
});

const errorsOf = (issues) => issues.filter(i => i.level === 'error');

test('a well-formed v2 unit has no errors', () => {
  const issues = validateUnit(unit());
  assert.deepEqual(errorsOf(issues), []);
});

test('unknown keys are errors in v2 units, warnings in v1-migrated ones', () => {
  const u = unit(); u.parts[0].pages[0].extra = 1;
  assert.ok(errorsOf(validateUnit(u)).some(i => i.path.endsWith('.extra')));
  u.origin.kind = 'v1-migrated';
  const issues = validateUnit(u);
  assert.ok(!errorsOf(issues).some(i => i.path.endsWith('.extra')));
  assert.ok(issues.some(i => i.level === 'warn' && i.path.endsWith('.extra')));
});

test('unresolved references and duplicate ids are errors', () => {
  const u = unit();
  u.parts[0].pages[0].blocks[0].md = '[[thm-9.9]]';
  u.parts[0].pages[1].id = 'p-why';
  const msgs = errorsOf(validateUnit(u)).map(i => i.msg).join('\n');
  assert.match(msgs, /thm-9\.9/);
  assert.match(msgs, /중복 ID/);
});

test('statement/proof must point at an entity; figure needs explains', () => {
  const u = unit();
  u.parts[0].pages[0].blocks[1].ref = 'nope';
  delete u.parts[0].pages[1].blocks[2].explains;
  const errs = errorsOf(validateUnit(u));
  assert.ok(errs.some(i => /nope/.test(i.msg) || i.path.includes('blocks[1]')));
  assert.ok(errs.some(i => i.path.includes('blocks[2]')));
});

test('proof step subsets must name existing steps', () => {
  const u = unit();
  u.parts[0].pages[1].blocks[1].steps = ['s1', 's7'];
  assert.ok(errorsOf(validateUnit(u)).some(i => /s7/.test(i.msg)));
});

test('math syntax errors block v2 units', () => {
  const u = unit();
  u.parts[0].pages[0].blocks[0].md = '닫히지 않은 $x';
  assert.ok(errorsOf(validateUnit(u)).length > 0);
});

test('buildIndex lists entities and pages with their unit', () => {
  const u = unit();
  const idx = buildIndex({ id: 'demo' }, [u]);
  assert.equal(idx.entities['thm-1.2'].unit, 'ch1');
  assert.equal(idx.pages['p-why'].unit, 'ch1');
  assert.ok(idx.entities['def-1.1'].page);
});

test('summarize counts errors and warnings; pageWeight is positive', () => {
  assert.deepEqual(summarize([{ level: 'error' }, { level: 'warn' }, { level: 'warn' }]), { errors: 1, warnings: 2 });
  assert.ok(pageWeight(unit().parts[0].pages[0]) > 0);
});
