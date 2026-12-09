// shared/migrate-v1.js — lossless conversion of a V1 chapter (chapter_info + learning_flow) into an mq@2 unit.
//
// Mapping (docs/v2/DESIGN.md §3 "V1 콘텐츠 보존"):
//   section                      -> part
//   big-picture card             -> page [text(context), box(intuition), figure?]
//   rigorous-logic block         -> entity (statement + proof steps) + page [statement, figure?, box(idea), proof(rigor)]
//   checkpoint / ox / conceptual -> page [figure?, question]          (layer "example": skipped in skim mode)
//   step4_final_review (legacy)  -> a final part "최종 복습"
// Every page keeps `legacy.key` = the V1 ink/progress card key ("sec3:5", "review:2") so the viewer can move
// old handwriting and progress onto the new stable page ids. The V1 cover card (sec0:0) has no page.
import { SCHEMA } from './schema.js';

const KIND = {
  Definition: ['definition', 'def'], Theorem: ['theorem', 'thm'], Lemma: ['lemma', 'lem'],
  Proposition: ['proposition', 'prop'], Corollary: ['corollary', 'cor'], Remark: ['remark', 'rem'],
  Example: ['example', 'ex'],
};

// Extra V1 arrays that a few generated pieces emitted next to step3_checkpoint. V1 never displayed them;
// V2 keeps them as additional question pages. Empty-string placeholders are dropped (reported).
const EXTRA_ITEM_ARRAYS = ['step3_final', 'step3_extra', 'step3_checkpoint2'];

function wrapViz(v) {
  if (!v || typeof v !== 'object') return null;
  return Object.assign({ kind: 'legacy' }, v);
}

function figureBlock(v) {
  const viz = wrapViz(v);
  if (!viz) return null;
  const b = { type: 'figure', viz };
  if (typeof v.caption === 'string' && v.caption.trim()) b.caption = v.caption;
  return b;
}

function entityId(block, ctx, sec, idx) {
  const [, prefix] = KIND[block.type] || KIND.Remark;
  const name = String(block.name || '');
  const m = /(\d+\.[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)/.exec(name);
  let id;
  if (m) {
    const num = m[1].toLowerCase();
    const ch = ctx.chapterNo;
    id = ch != null && (num === String(ch) || num.startsWith(ch + '.')) ? `${prefix}-${num}` : `${prefix}-${ctx.unitId}-${num}`;
  } else {
    id = `${prefix}-${ctx.unitId}-s${sec + 1}-${idx + 1}`;
  }
  return uniq(id, ctx.used);
}

function uniq(id, used) {
  let out = id, n = 1;
  while (used.has(out)) { n++; out = `${id}-${String.fromCharCode(96 + n)}`; }
  used.add(out);
  return out;
}

function proofSteps(ps) {
  const arr = Array.isArray(ps) ? ps : (typeof ps === 'string' && ps.trim() ? [ps] : []);
  return arr.filter(s => typeof s === 'string' && s.trim()).map((s, i) => ({ id: `s${i + 1}`, md: s }));
}

function questionPage(item, n, base, key, report, where) {
  const t = item.type || 'checkpoint';
  const blocks = [];
  let title;
  if (t === 'ox') {
    title = `O/X 퀴즈 ${n}`;
    const key2 = String(item.answer || '').trim().toUpperCase() === 'O' ? 'O' : 'X';
    blocks.push({ type: 'question', kind: 'truefalse', prompt: item.question || '', key: key2, answer: item.explanation || '(해설 없음)' });
  } else if (t === 'conceptual') {
    title = `개념 질문 ${n}`;
    const q = { type: 'question', kind: 'open', prompt: item.question || '', answer: item.answer || '(답안 없음)' };
    if (item.hint) q.hint = item.hint;
    blocks.push(q);
  } else {
    title = `확인 문제 ${n}`;
    const fig = figureBlock(item.visualization);
    if (fig) blocks.push(fig);
    const q = { type: 'question', kind: 'open', prompt: item.problem || item.question || '', answer: item.solution || item.answer || '(풀이 없음)' };
    if (item.hint) q.hint = item.hint;
    blocks.push(q);
  }
  for (const k of Object.keys(item)) {
    if (!['type', 'problem', 'hint', 'solution', 'visualization', 'question', 'answer', 'explanation'].includes(k)) {
      if (typeof item[k] === 'string' && item[k].trim()) blocks.push({ type: 'box', tone: 'note', title: '참고', md: item[k] });
      report.push(`${where}: 질문 항목의 비표준 필드 "${k}" ${typeof item[k] === 'string' && item[k].trim() ? '→ 참고 상자로 보존' : '(빈 값) 버림'}`);
    }
  }
  const page = { id: base, title, layer: 'example', blocks };
  if (key) page.legacy = { key };
  return page;
}

/**
 * @param v1   V1 chapter JSON
 * @param opts { sourceId, unitId, topicId, chapterNo (number|null), used: Set (entity/page ids across the source) }
 * @returns { unit, report: string[] }
 */
export function migrateChapter(v1, opts) {
  const ctx = { unitId: opts.unitId, chapterNo: opts.chapterNo, used: opts.used || new Set() };
  const report = [];
  const ci = v1.chapter_info || {};
  const entities = [];
  const parts = [];
  const U = opts.unitId;

  (v1.learning_flow || []).forEach((sec, si) => {
    const pages = [];
    const pid = (k) => uniq(`p-${U}-s${si + 1}-${k}`, ctx.used);
    let card = si === 0 ? 1 : 0; // V1 deck: section 0 starts with the cover card
    const where = `${U} 절 ${si + 1}`;

    // big picture
    const bp = sec.step1_big_picture || {};
    const bpBlocks = [];
    if (bp.context) bpBlocks.push({ type: 'text', md: bp.context });
    if (bp.hidden_intuition) bpBlocks.push({ type: 'box', tone: 'intuition', title: '한눈에 보는 직관', md: bp.hidden_intuition });
    const bpFig = figureBlock(bp.visualization);
    if (bpFig) bpBlocks.push(bpFig);
    if (!bpBlocks.length) bpBlocks.push({ type: 'text', md: '(이 절의 개관이 비어 있습니다)' });
    pages.push({ id: pid('0'), title: '큰 그림', blocks: bpBlocks, legacy: { key: `sec${si}:${card}` } });
    card++;

    // rigorous logic
    (sec.step2_rigorous_logic || []).forEach((b, bi) => {
      const [kind] = KIND[b.type] || KIND.Remark;
      if (!KIND[b.type]) report.push(`${where}: 알 수 없는 블록 타입 ${b.type} → remark`);
      const eid = entityId(b, ctx, si, bi);
      const ent = { id: eid, kind, statement: b.formal_statement || '(진술 없음)' };
      if (b.name) ent.name = b.name;
      const steps = proofSteps(b.proof_steps);
      if (steps.length) ent.proof = { steps };
      ent.source = { loc: String(sec.section_title || '').split(/\s+/)[0] };
      entities.push(ent);

      const blocks = [{ type: 'statement', ref: eid }];
      const fig = figureBlock(b.visualization);
      if (fig) blocks.push(fig);
      if (b.idea_behind_proof) blocks.push({ type: 'box', tone: 'idea', title: '핵심 아이디어 · 증명의 출처', md: b.idea_behind_proof });
      if (steps.length) blocks.push({ type: 'proof', ref: eid, layer: 'rigor' });
      for (const k of Object.keys(b)) {
        if (!['type', 'name', 'formal_statement', 'idea_behind_proof', 'proof_steps', 'visualization'].includes(k)) {
          if (typeof b[k] === 'string' && b[k].trim()) blocks.push({ type: 'box', tone: 'note', title: '참고', md: b[k] });
          report.push(`${where}: 논리 블록의 비표준 필드 "${k}" → 참고 상자로 보존`);
        }
      }
      pages.push({ id: pid(String(pages.length)), title: b.name || kindLabel(kind), about: [eid], blocks, legacy: { key: `sec${si}:${card}` } });
      card++;
    });

    // checkpoint + review items
    let n = { checkpoint: 0, ox: 0, conceptual: 0 };
    const pushItem = (item, legacyKey) => {
      const t = item && item.type ? item.type : 'checkpoint';
      const tt = n[t] !== undefined ? t : 'checkpoint';
      n[tt]++;
      pages.push(questionPage(item, n[tt], pid(String(pages.length)), legacyKey, report, where));
    };
    (sec.step3_checkpoint || []).forEach((item) => { pushItem(item, `sec${si}:${card}`); card++; });
    for (const k of EXTRA_ITEM_ARRAYS) {
      if (Array.isArray(sec[k])) { sec[k].forEach(item => pushItem(item, null)); report.push(`${where}: "${k}" 항목 ${sec[k].length}개 → 질문 페이지로 보존(V1에서는 표시되지 않던 항목)`); }
    }
    for (const k of Object.keys(sec)) {
      if (['section_title', 'step1_big_picture', 'step2_rigorous_logic', 'step3_checkpoint'].includes(k) || EXTRA_ITEM_ARRAYS.includes(k)) continue;
      if (typeof sec[k] === 'string' && !sec[k].trim()) report.push(`${where}: 빈 필드 "${k}" 버림`);
      else report.push(`${where}: 알 수 없는 절 필드 "${k}" — 버리지 않도록 확인 필요`);
    }

    parts.push({ id: `pt-${U}-${si + 1}`, title: sec.section_title || `절 ${si + 1}`, pages });
  });

  // legacy chapter-level final review
  const fr = v1.step4_final_review;
  if (fr && ((fr.ox_quizzes || []).length || (fr.conceptual_questions || []).length)) {
    const pages = [];
    let i = 0;
    (fr.ox_quizzes || []).forEach((q, j) => { pages.push(questionPage(Object.assign({ type: 'ox' }, q), j + 1, uniq(`p-${U}-review-${i}`, ctx.used), `review:${i}`, report, `${U} 최종 복습`)); i++; });
    (fr.conceptual_questions || []).forEach((q, j) => { pages.push(questionPage(Object.assign({ type: 'conceptual' }, q), j + 1, uniq(`p-${U}-review-${i}`, ctx.used), `review:${i}`, report, `${U} 최종 복습`)); i++; });
    parts.push({ id: `pt-${U}-review`, title: '최종 복습', pages });
  }

  for (const k of Object.keys(v1)) {
    if (!['chapter_info', 'learning_flow', 'step4_final_review'].includes(k)) report.push(`${U}: 알 수 없는 최상위 필드 "${k}"`);
  }

  const unit = {
    schema: SCHEMA.unit,
    id: U,
    source: opts.sourceId,
    title: ci.title || U,
    origin: { kind: 'v1-migrated', notes: ci.source ? `V1 출처 표기: ${ci.source}` : 'V1 콘텐츠 변환본' },
    legacy: { topic: opts.topicId },
    entities,
    parts,
  };
  if (ci.overall_goal) unit.summary = ci.overall_goal;
  return { unit, report };
}

function kindLabel(kind) {
  return ({ definition: '정의', theorem: '정리', lemma: '보조정리', proposition: '명제', corollary: '따름정리',
    remark: '참고', example: '예', notation: '표기', conjecture: '추측', axiom: '공리', exercise: '연습문제' })[kind] || kind;
}
export { kindLabel };
