import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, scanMd, renderMd, renderInline, toPlain, escapeHtml } from '../shared/md.js';

test('tokenize: text, inline and display math', () => {
  const { tokens, errors } = tokenize('a $x^2$ b $$\\sum_i i$$ c');
  assert.deepEqual(errors, []);
  assert.deepEqual(tokens.map(t => t.t), ['text', 'math', 'text', 'math', 'text']);
  assert.equal(tokens[1].tex, 'x^2');
  assert.equal(tokens[1].display, false);
  assert.equal(tokens[3].tex, '\\sum_i i');
  assert.equal(tokens[3].display, true);
});

test('tokenize: $ inside braces does not close math (as KaTeX auto-render)', () => {
  const { tokens, errors } = tokenize('$K=(\\text{$A$쪽})$ 끝');
  assert.deepEqual(errors, []);
  assert.equal(tokens[0].t, 'math');
  assert.equal(tokens[0].tex, 'K=(\\text{$A$쪽})');
});

test('tokenize: escaped dollar is literal', () => {
  const { tokens } = tokenize('가격 \\$5');
  assert.equal(tokens.length, 1);
  assert.equal(tokens[0].t, 'text');
  assert.ok(tokens[0].v.includes('$5'));
});

test('tokenize: unclosed math is an error', () => {
  assert.ok(tokenize('a $x b').errors.length > 0);
});

test('refs: local, cross-source and labelled', () => {
  const { refs, errors } = scanMd('[[thm-2.1]] 와 [[hatcher:def-1.1|기본군]]');
  assert.deepEqual(errors, []);
  assert.deepEqual(refs.map(r => [r.source, r.id, r.label ?? null]), [[null, 'thm-2.1', null], ['hatcher', 'def-1.1', '기본군']]);
});

test('renderMd escapes HTML and never passes raw tags through', () => {
  const html = renderMd('<script>alert(1)</script> **굵게** <img src=x onerror=y>');
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('<strong>굵게</strong>'));
});

test('renderMd: paragraphs, lists, display paragraph', () => {
  const html = renderMd('첫 문단\n둘째 줄\n\n- 가\n- 나\n\n$$x$$', { math: (tex, d) => `<m d="${d}">${tex}</m>` });
  assert.match(html, /<p>첫 문단<br>둘째 줄<\/p>/);
  assert.match(html, /<ul><li>가<\/li><li>나<\/li><\/ul>/);
  assert.match(html, /md-display/);
  assert.ok(html.includes('<m d="true">x</m>'));
});

test('ref hook receives parsed refs; math hook output is not re-escaped', () => {
  const seen = [];
  const out = renderInline('see [[lem-1|보조정리]] and $a<b$', {
    ref: (r) => { seen.push(r); return `<a>${r.id}</a>`; },
    math: (tex) => `<k>${escapeHtml(tex)}</k>`,
  });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].label, '보조정리');
  assert.ok(out.includes('<a>lem-1</a>'));
  assert.ok(out.includes('<k>a&lt;b</k>'));
});

test('toPlain keeps TeX source in $…$', () => {
  assert.equal(toPlain('정리: $x+1$이다'), '정리: $x+1$이다');
});
