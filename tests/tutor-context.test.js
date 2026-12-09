import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTutorMessages, asSinglePrompt, normalizeMath, INTENTS } from '../shared/tutor-context.js';

const unit = {
  id: 'ch1', title: '1장 매칭', summary: '매칭 이론',
  entities: [{ id: 'thm-1', kind: 'theorem', label: '정리 1', statement: '최대 매칭은 증가 경로가 없다', proof: { steps: [{ id: 's1', md: '대칭차를 본다' }] } }],
  parts: [{ id: 'pt', title: '파트', pages: [
    { id: 'p1', title: '앞 페이지', goal: 'g1', blocks: [{ type: 'text', id: 'b1', md: '앞 내용' }] },
    { id: 'p2', title: '정리 1', goal: '증명 이해', takeaway: '대칭차', blocks: [
      { type: 'statement', id: 'b1', ref: 'thm-1' },
      { type: 'question', id: 'b2', kind: 'open', prompt: '왜?', answer: '비밀 답' },
    ] },
  ] }],
};
const flat = unit.parts[0].pages.map((page, i) => ({ page, part: unit.parts[0], partIndex: 0, pageIndex: i, i }));
const entityOf = (id) => unit.entities.find(e => e.id === id) || null;

test('context carries page, entity, selection and position', () => {
  const { messages, contextText } = buildTutorMessages({
    unit, source: { title: 'Graph Theory' }, flat, index: 1, entityOf,
    selection: { text: '증가 경로', blockId: 'b1' }, intent: 'why', history: [],
  });
  assert.equal(messages[0].role, 'system');
  assert.equal(messages[messages.length - 1].role, 'user');
  for (const s of ['1장 매칭', '정리 1', '최대 매칭은 증가 경로가 없다', '증가 경로', '앞 페이지']) assert.ok(contextText.includes(s), s);
});

test('question answers are not handed to the tutor up front', () => {
  const { contextText } = buildTutorMessages({ unit, source: {}, flat, index: 1, entityOf, intent: 'why', history: [] });
  assert.ok(!contextText.includes('비밀 답'));
});

test('budget keeps the selection even when context is huge', () => {
  const big = JSON.parse(JSON.stringify(unit));
  big.parts[0].pages[1].blocks.push({ type: 'text', id: 'b3', md: '긴 글 '.repeat(5000) });
  const f2 = big.parts[0].pages.map((page, i) => ({ page, part: big.parts[0], partIndex: 0, pageIndex: i, i }));
  const { contextText } = buildTutorMessages({ unit: big, source: {}, flat: f2, index: 1, entityOf, selection: { text: '선택한 문장', blockId: 'b3' }, intent: 'rigor', history: [], budget: 4000 });
  assert.ok(contextText.includes('선택한 문장'));
  assert.ok(contextText.length < 6000);
});

test('history is passed as prior turns; free questions use the typed text', () => {
  const { messages, ask } = buildTutorMessages({ unit, source: {}, flat, index: 1, entityOf, intent: 'free', question: '반례는?',
    history: [{ role: 'user', content: '이전 질문' }, { role: 'assistant', content: '이전 답' }] });
  assert.ok(messages.some(m => m.role === 'assistant' && m.content === '이전 답'));
  assert.ok(ask.includes('반례는?'));
  assert.ok(asSinglePrompt(messages).includes('반례는?'));
});

test('every quick intent has a label and a question', () => {
  for (const [k, v] of Object.entries(INTENTS)) { assert.ok(v.label, k); assert.ok(v.ask, k); }
});

test('normalizeMath turns \\( \\) and \\[ \\] into $ delimiters', () => {
  const s = String.raw`a \( k_S \le |S| \) b \[ x^2 \] c $y$`;
  assert.equal(normalizeMath(s), String.raw`a $k_S \le |S|$ b $$x^2$$ c $y$`);
});
