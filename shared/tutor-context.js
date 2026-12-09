// shared/tutor-context.js — what the AI tutor is told (docs/v2/DESIGN.md §6, plan §8.3).
// Pure: given the unit, the current page and the learner's selection, build OpenAI-style chat messages.
// Context is filled by priority under a character budget, so a question never ships the whole chapter.
import { toPlain } from './md.js';

export const INTENTS = {
  why: { label: '왜 성립?', ask: '이 부분이 왜 성립하는지 설명해 주세요. 어떤 가정·앞선 결과가 어디에 쓰이는지 짚어 주세요.' },
  intuition: { label: '직관', ask: '이 부분을 직관적으로 설명해 주세요. 막연한 비유 대신 실제 수학적 예, 특수한 경우, 구체적 계산이나 구조적 관찰로 보여 주세요.' },
  example: { label: '예제', ask: '구체적인 예를 보여 주세요. 손으로 확인할 수 있는 가장 작은 예를 먼저, 가능하면 가정 하나가 깨질 때 결론도 깨지는 반례도 함께요.' },
  rigor: { label: '더 엄밀하게', ask: '이 부분을 빠진 단계 없이 엄밀하게 풀어 주세요. 각 단계의 근거(정의·정리·가정)를 밝혀 주세요.' },
  motivation: { label: '왜 도입?', ask: '이 개념(또는 이 단계)을 왜 도입했는지 설명해 주세요. 이것이 없으면 무엇이 안 되는지, 무엇을 가능하게 하는지요.' },
};

export const SYSTEM_RULES = [
  '당신은 대학원 수학을 공부하는 학습자 곁의 튜터입니다. 학습자는 아래 "학습 맥락"의 페이지를 읽다가 질문합니다.',
  '- 한국어로 답하고, 수식은 KaTeX 문법으로 $...$(인라인), $$...$$(별행)에 씁니다. HTML은 쓰지 않습니다.',
  '- 학습 맥락에 있는 정의·정리·표기를 기준으로 답하고, 다른 관례를 쓰면 그렇다고 밝힙니다.',
  '- 질문에 바로 답합니다. 서론·칭찬·요약 반복·막연한 비유를 빼고, 구체적인 예·특수한 경우·계산·구조적 관찰로 설명합니다.',
  '- 길이는 질문이 요구하는 만큼만. 짧은 확인 질문에는 몇 문장으로 답합니다.',
  '- 확실하지 않은 부분은 확실하지 않다고 표시하고, 추측을 사실처럼 말하지 않습니다. 원문 진술에 오류가 있어 보이면 근거와 함께 지적합니다.',
].join('\n');

const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

function entityLine(e) {
  if (!e) return '';
  const name = [e.label, e.name].filter(Boolean).join(' ');
  return `[${e.kind}${name ? ' ' + name : ''}] ${toPlain(e.statement || '')}`;
}

// Plain text of one block (answers of questions only when the learner is asking about that block).
export function blockPlain(b, entityOf, { withAnswer = false } = {}) {
  const P = (s) => toPlain(s || '');
  switch (b.type) {
    case 'text': return P(b.md);
    case 'box': return `(${b.tone}${b.title ? ': ' + P(b.title) : ''}) ${P(b.md)}`;
    case 'statement': return entityLine(entityOf(b.ref));
    case 'proof': {
      const e = b.ref ? entityOf(b.ref) : null;
      const all = b.ref ? ((e && e.proof && e.proof.steps) || []) : (b.steps || []);
      const steps = b.ref && b.steps ? all.filter(s => b.steps.includes(s.id)) : all;
      return `증명${e ? ' (' + [e.label, e.name].filter(Boolean).join(' ') + ')' : ''}:\n` +
        steps.map((s, i) => `${i + 1}. ${P(s.md)}${b.notes && b.notes[s.id] ? `\n   해설: ${P(b.notes[s.id])}` : ''}`).join('\n');
    }
    case 'figure': return `[그림] ${P(b.caption)} ${b.explains ? '— 보여 주는 것: ' + P(b.explains) : ''}`.trim();
    case 'question': return `[자기점검 문제] ${P(b.prompt)}${withAnswer ? `\n힌트: ${P(b.hint)}\n답/해설: ${b.key ? b.key + ' — ' : ''}${P(b.answer)}` : ''}`;
    case 'table': return [b.head || [], ...(b.rows || [])].map(r => r.map(P).join(' | ')).join('\n');
    case 'supplement': return `[보충] ${P(b.md)}`;
  }
  return '';
}

/**
 * @param o.unit, o.source ({title, authors}), o.flat ([{page, part}]), o.index (current position in flat)
 * @param o.selection { text, blockId } | null
 * @param o.intent key of INTENTS | 'free'
 * @param o.question free text (required for 'free', optional addition otherwise)
 * @param o.history [{role:'user'|'assistant', content}] earlier turns of this page's thread
 * @param o.entityOf (id) -> entity | null
 * @param o.budget max characters of the context block (default 9000)
 */
export function buildTutorMessages(o) {
  const budget = o.budget || 9000;
  const { unit, flat, index, entityOf } = o;
  const here = flat[index];
  const page = here.page;
  const sel = o.selection || null;
  const selBlock = sel && sel.blockId ? page.blocks.find(b => b.id === sel.blockId) : null;

  // ---- pieces, highest priority first
  const pieces = [];
  const add = (key, title, text, max) => { if (text && text.trim()) pieces.push({ key, title, text: clip(text.trim(), max) }); };

  add('selection', '학습자가 선택한 부분', sel && sel.text, 1500);
  if (selBlock) add('block', '선택 부분이 들어 있는 블록 전체', blockPlain(selBlock, entityOf, { withAnswer: true }), 2500);
  add('page', `현재 페이지: ${toPlain(page.title)}`,
    [page.goal ? `이 페이지의 목표: ${toPlain(page.goal)}` : '',
      page.blocks.filter(b => b !== selBlock).map(b => blockPlain(b, entityOf)).filter(Boolean).join('\n\n'),
      page.takeaway ? `핵심 한 줄: ${toPlain(page.takeaway)}` : ''].filter(Boolean).join('\n\n'), 3200);

  // entities this page is about or refers to
  const ids = new Set(page.about || []);
  for (const b of page.blocks) if ((b.type === 'statement' || b.type === 'proof') && b.ref) ids.add(b.ref);
  const refRe = /\[\[(?:[a-z0-9-]+:)?([a-z][a-z0-9._-]*)(?:\|[^\]]*)?\]\]/g;
  for (const b of page.blocks) for (const k of ['md', 'prompt', 'answer', 'explains', 'caption']) {
    if (typeof b[k] === 'string') for (const m of b[k].matchAll(refRe)) ids.add(m[1]);
  }
  const ents = [...ids].map(id => entityOf(id)).filter(Boolean);
  add('entities', '관련 정의·정리 (원문 진술)', ents.map(e => clip(entityLine(e), 700)).join('\n'), 3000);

  // position in the argument
  const near = [];
  for (let d = -2; d <= 2; d++) {
    const x = flat[index + d];
    if (!x || d === 0) continue;
    near.push(`${d < 0 ? '앞' : '뒤'} 페이지: ${toPlain(x.page.title)}${x.page.takeaway ? ' — ' + toPlain(x.page.takeaway) : ''}`);
  }
  add('position', `논증 속 위치 (묶음: ${toPlain(here.part.title)}, ${index + 1}/${flat.length}쪽)`, near.join('\n'), 1200);
  add('unit', `단원: ${toPlain(unit.title)}${o.source ? ` — ${o.source.title}${o.source.authors ? ' (' + o.source.authors.join(', ') + ')' : ''}` : ''}`, toPlain(unit.summary || ''), 500);

  // ---- fill by priority under the budget, then print in reading order
  let used = 0;
  const kept = [];
  for (const p of pieces) {
    const cost = p.title.length + p.text.length + 8;
    if (used + cost > budget) {
      const room = budget - used - p.title.length - 8;
      if (room > 300) { kept.push(Object.assign({}, p, { text: clip(p.text, room) })); used = budget; }
      continue;
    }
    kept.push(p); used += cost;
  }
  const order = ['unit', 'position', 'page', 'entities', 'block', 'selection'];
  kept.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const contextText = kept.map(p => `### ${p.title}\n${p.text}`).join('\n\n');

  const intent = INTENTS[o.intent];
  let ask = intent ? intent.ask : '';
  if (o.question && o.question.trim()) ask = ask ? `${ask}\n추가로: ${o.question.trim()}` : o.question.trim();
  if (sel && sel.text && intent) ask = `「${clip(sel.text, 300)}」 — ${ask}`;

  const history = (o.history || []).slice(-6).map(m => ({ role: m.role, content: clip(m.content, 1800) }));
  const messages = [
    { role: 'system', content: `${SYSTEM_RULES}\n\n## 학습 맥락\n${contextText}` },
    ...history,
    { role: 'user', content: ask || '이 페이지에서 핵심이 무엇인지 설명해 주세요.' },
  ];
  return { messages, contextText, ask };
}

// One self-contained text for "copy prompt" fallback (paste into any chat service).
export function asSinglePrompt(messages) {
  return messages.map(m => (m.role === 'system' ? m.content : `${m.role === 'user' ? '질문' : '이전 답변'}:\n${m.content}`)).join('\n\n');
}

// Models often answer with \( … \) / \[ … \] although the rules ask for $ … $; render them all the same.
export function normalizeMath(s) {
  return String(s || '')
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => '$$' + m.trim() + '$$')
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => '$' + m.trim() + '$');
}
