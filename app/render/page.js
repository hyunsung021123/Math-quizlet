// Page → HTML. Every block is wrapped in <section class="blk" data-block="id"> so the tutor, supplements and
// patches can address it. Interactive parts (folds, answers, figures) are wired by hydrate().
import { md, mdInline, escapeHtml as esc } from './markup.js';
import { blockOpen } from '../depth.js';
import { filmHTML } from '../films/player.js';
import { readingPlan } from './ch8-reading.js';
import { normalizeMath } from '../../shared/tutor-context.js';
import { KIND_KO, KIND_CLASS, entityTitle } from '../content.js';

let uidN = 0;
const uid = (p) => `${p}-${++uidN}`;

const TONE = {
  intuition: ['직관', 'tone-intuition'], example: ['예', 'tone-example'], observation: ['관찰', 'tone-observation'],
  warning: ['주의', 'tone-warning'], question: ['생각해 볼 물음', 'tone-question'], note: ['참고', 'tone-note'],
  summary: ['정리', 'tone-summary'], idea: ['아이디어', 'tone-idea'],
};

function fold(label, inner, open, cls = '') {
  return `<div class="fold ${cls}"><button type="button" class="fold-btn${open ? ' is-open' : ''}" data-fold aria-expanded="${open}">` +
    `<span class="chev" aria-hidden="true">▸</span><span>${label}</span></button>` +
    `<div class="collapse${open ? ' open' : ''}"><div class="collapse-inner">${inner}</div></div></div>`;
}

function toggleBtn(target, more, less, cls = 'btn ghost') {
  return `<button type="button" class="${cls}" data-action="toggle" data-target="${target}" data-more="${esc(more)}" data-less="${esc(less)}">${esc(more)}</button>`;
}

function stepFig(f, ctx) {
  const k = ctx.figures.push(f.viz) - 1;
  return `<figure class="figure step-fig"><div class="viz-host" data-viz="${k}"></div>` +
    (f.caption ? `<div class="fig-explains">${md(f.caption)}</div>` : '') + `</figure>`;
}

function proofList(steps, notes, figs, ctx) {
  return `<ol class="proof-list">` + steps.map(s => {
    const why = s.why ? `<div class="step-why"><span>근거</span>${mdInline(s.why)}</div>` : '';
    const note = notes && notes[s.id] ? `<div class="step-note">${md(notes[s.id])}</div>` : '';
    const fg = figs && ctx && figs[s.id] ? stepFig(figs[s.id], ctx) : '';
    return `<li data-step="${esc(s.id || '')}">${fg}<div class="prose">${md(s.md)}</div>${why}${note}</li>`;
  }).join('') + `</ol>`;
}

function claimHTML(e, ctx, full, hideName) {
  if (!e) return `<div class="claim claim-missing">참조한 정의·정리를 찾을 수 없습니다.</div>`;
  const ko = KIND_KO[e.kind] || e.kind, cls = KIND_CLASS[e.kind] || 'rem';
  const number = ctx.reading && e.label?.match(/8\.\d+/)?.[0];
  const title = ctx.reading ? [number, hideName ? '' : mdInline(e.name || '')].filter(Boolean).join('　')
    : hideName ? '' : e.label && e.name ? `${mdInline(e.label)} <span class="claim-sub">(${mdInline(e.name)})</span>` : mdInline(e.label || e.name || '');
  let proof = '';
  if (full && e.proof && e.proof.steps && e.proof.steps.length) {
    proof = fold('증명 보기', `<div class="proof">${proofList(e.proof.steps)}</div>`, blockOpen('rigor', ctx.depth), 'layer-fold');
  }
  const src = e.source && (e.source.loc || e.source.page) ? `<span class="claim-src">${esc([e.source.loc, e.source.page ? 'p.' + e.source.page : ''].filter(Boolean).join(' · '))}</span>` : '';
  return `<article class="claim" data-entity="${esc(e.id)}"><div class="claim-top"><span class="claim-type type-${cls}">${esc(ko)}</span>` +
    `<span class="claim-name">${title}</span>${src}</div><div class="claim-statement prose">${md(e.statement || '')}</div>${proof}</article>`;
}

function questionHTML(b, ctx) {
  const hid = uid('h'), aid = uid('a');
  const tf = b.kind === 'truefalse';
  const ans = tf
    ? `<div class="ox-ans"><span class="ox-badge ox-${b.key === 'O' ? 'O' : 'X'}">${b.key === 'O' ? 'O' : 'X'}</span><div class="ox-exp prose">${md(b.answer)}</div></div>`
    : `<div class="box sol"><div class="box-label">풀이</div><div class="prose">${md(b.answer)}</div></div>`;
  const grade = `<div class="self-grade" data-grade="${esc(b.id || '')}"><span>스스로 확인:</span>` +
    `<button type="button" class="chip" data-grade-val="ok">맞혔다</button><button type="button" class="chip" data-grade-val="unsure">헷갈렸다</button></div>`;
  return `<div class="qa"><div class="qa-q"><span class="qa-tag">${tf ? 'O/X' : 'Q'}</span><div class="prose">${md(b.prompt)}</div></div>` +
    `<div class="qa-actions">${b.hint ? toggleBtn(hid, '힌트 보기', '힌트 숨기기') : ''}${toggleBtn(aid, tf ? '정답 확인' : '풀이 보기', '숨기기', 'btn')}</div>` +
    (b.hint ? `<div class="collapse" id="${hid}"><div class="collapse-inner"><div class="box hint"><div class="box-label">힌트</div><div class="prose">${md(b.hint)}</div></div></div></div>` : '') +
    `<div class="collapse" id="${aid}"><div class="collapse-inner">${ans}${grade}</div></div></div>`;
}

function blockInner(b, ctx) {
  switch (b.type) {
    case 'text': return `<div class="prose">${md(b.md)}</div>`;
    case 'box': {
      const [label, cls] = TONE[b.tone] || TONE.note;
      const head = b.title ? mdInline(b.title) : esc(label);
      if (b.collapsed) return `<div class="tbox ${cls}">${fold(head, `<div class="prose">${md(b.md)}</div>`, false, 'tbox-fold')}</div>`;
      return `<div class="tbox ${cls}"><div class="tbox-head">${head}</div><div class="prose">${md(b.md)}</div></div>`;
    }
    case 'statement': {
      const e = ctx.entityOf(b.ref);
      // the page title often is the entity's name (always for V1-converted pages): don't print it twice
      return claimHTML(e, ctx, b.show === 'full', !!(e && ctx.pageTitle && entityTitle(e) === ctx.pageTitle));
    }
    case 'proof': {
      let steps, title = b.title ? mdInline(b.title) : '증명';
      if (b.ref) {
        const e = ctx.entityOf(b.ref);
        const all = (e && e.proof && e.proof.steps) || [];
        steps = b.steps ? all.filter(s => b.steps.includes(s.id)) : all;
        if (!b.title && e) title = `증명 — ${mdInline(entityTitle(e))}`;
        if (b.steps && e) title += ` <span class="proof-part">(${steps.length}/${all.length}단계)</span>`;
      } else steps = b.steps || [];
      return `<div class="proof"><div class="proof-head">${title}</div>${proofList(steps, b.notes, b.figs, ctx)}</div>`;
    }
    case 'figure': {
      const k = ctx.figures.push(b.viz) - 1;
      return `<figure class="figure"><div class="viz-host" data-viz="${k}"></div>` +
        (b.caption ? `<figcaption class="figure-caption prose">${md(b.caption)}</figcaption>` : '') +
        (b.explains ? `<div class="fig-explains">${md(b.explains)}</div>` : '') + `</figure>`;
    }
    case 'question': return questionHTML(b, ctx);
    case 'table': {
      const head = b.head ? `<thead><tr>${b.head.map(c => `<th>${mdInline(c)}</th>`).join('')}</tr></thead>` : '';
      const rows = b.rows.map(r => `<tr>${r.map(c => `<td>${mdInline(c)}</td>`).join('')}</tr>`).join('');
      return `<div class="tbl-wrap"><table class="tbl">${head}<tbody>${rows}</tbody></table></div>` +
        (b.caption ? `<div class="figure-caption prose">${md(b.caption)}</div>` : '');
    }
    case 'supplement': return suppHTML(b, false);
  }
  return '';
}

function suppHTML(s, isLocal) {
  const who = s.origin === 'editor' ? '편집자' : '튜터';
  const st = s.status === 'verified' ? '검증됨' : '미검증';
  return `<div class="supp${s.status === 'verified' ? ' is-verified' : ''}"><div class="supp-head"><span>보충 · ${who} · ${st}</span>` +
    (isLocal ? `<button type="button" class="supp-del" data-supp-del="${esc(s.id)}" title="이 보충 삭제">삭제</button>` : '') + `</div>` +
    (s.question ? `<div class="supp-q">Q. ${mdInline(s.question)}</div>` : '') + `<div class="prose">${md(isLocal ? normalizeMath(s.md) : s.md)}</div></div>`;
}

function blockHTML(b, ctx) {
  const layer = b.layer || 'core';
  const open = ctx.reading || blockOpen(layer, ctx.depth);
  let body = blockInner(b, ctx);
  if (!open) {
    let label = layer === 'rigor'
      ? (b.type === 'proof' ? '엄밀한 증명 펼치기' : '엄밀한 세부 펼치기')
      : (b.type === 'question' ? '연습 문제 펼치기' : '예제·보충 펼치기');
    if (layer === 'rigor' && ctx.hasRoute && b.ref) {
      const e = ctx.entityOf(b.ref);
      const number = e?.label?.match(/\d+\.\d+/)?.[0];
      if (number) label = esc((KIND_KO[e.kind] || '정리') + ' ' + number + (b.type === 'proof' ? ' 증명' : ''));
    }
    body = fold(label, body, false, 'layer-fold');
  }
  if (b.waypoint) body = `<h3 class="stage-heading">${mdInline(b.title)}</h3>` +
    filmHTML(ctx.filmPage, b.id) + `<div class="prose">${md(b.md)}</div>`;
  return `<section class="blk blk-${b.type} layer-${layer}" data-block="${esc(b.id || '')}">` +
    `<button type="button" class="blk-ask" data-ask="${esc(b.id || '')}" title="이 부분을 튜터에게 묻기" aria-label="튜터에게 묻기">?</button>${body}</section>`;
}

/**
 * ctx: { depth, entityOf(id), supplements: [{id, after, ...}], progress, first: bool, unit }
 * returns { html, figures }
 */
export function pageHTML(page, ctx) {
  ctx.figures = [];
  ctx.pageTitle = page.title;
  ctx.filmPage = page;
  const plan = readingPlan(page);
  ctx.reading = !!plan;
  ctx.hasRoute = page.blocks.some(b => b.waypoint);
  const supp = ctx.supplements || [];
  const placed = new Set();
  function renderBlock(b) {
    let html = blockHTML(b, ctx);
    for (const s of supp) if (s.after === b.id && !placed.has(s.id)) { placed.add(s.id); html += `<section class="blk blk-supplement local-supp" data-block="${esc(s.id)}">${suppHTML(s, true)}</section>`; }
    return html;
  }
  let blocks = plan ? plan.map(group => {
    const html = group.blocks.map(renderBlock).join('');
    if (!group.title) return html;
    return fold(esc(group.title), `<div class="reading-notes">${html}</div>`, ctx.depth === 'rigor', 'reading-fold');
  }).join('') : page.blocks.map(renderBlock).join('');
  for (const s of supp) if (!placed.has(s.id)) blocks += `<section class="blk blk-supplement local-supp" data-block="${esc(s.id)}">${suppHTML(s, true)}</section>`;

  const pr = ctx.progress || {};
  const film = filmHTML(page);
  const goal = page.goal ? `<p class="page-goal">${mdInline(page.goal)}</p>` : '';
  const head = `<header class="page-head"><h2 class="page-title">${mdInline(page.title)}</h2>` +
    (film ? '' : goal) + '</header>' + (film ? film + goal : '');
  const foot = (!plan && page.takeaway ? `<div class="takeaway"><span>핵심</span><div>${mdInline(page.takeaway)}</div></div>` : '') +
    `<div class="page-marks"><button type="button" class="mark-btn${pr.ok ? ' is-on' : ''}" data-mark="ok" aria-pressed="${!!pr.ok}">✓ 이해했다</button>` +
    `<button type="button" class="mark-btn flag${pr.flag ? ' is-on' : ''}" data-mark="flag" aria-pressed="${!!pr.flag}">⚑ 다시 보기</button></div>`;
  const stops = page.blocks.filter(b => b.type === 'box' && b.waypoint);
  const path = stops.length ? '<nav class="proof-route" aria-label="증명 단계">' +
    stops.map((b,i) => `<button type="button" data-waypoint="${esc(b.id)}">${i+1} ${esc(b.waypoint)}</button>`).join('') + '</nav>' : '';
  return { html: head + path + `<div class="page-blocks">${blocks}</div>` + foot, figures: ctx.figures };
}

// Review summary: titles, takeaways and statements of the whole unit on one scroll.
export function reviewHTML(unit, flat, ctx) {
  let out = `<div class="review"><div class="review-intro"><h2>${mdInline(unit.title)} — 복습 요약</h2>` +
    (unit.summary ? `<p>${mdInline(unit.summary)}</p>` : '') +
    `<p class="muted">페이지 제목·핵심 한 줄·다루는 정의와 정리만 모았습니다. 항목을 누르면 그 페이지로 갑니다.</p></div>`;
  let curPart = -1;
  for (const x of flat) {
    if (x.partIndex !== curPart) {
      if (curPart >= 0) out += `</div>`;
      curPart = x.partIndex;
      out += `<div class="review-part"><h3>${mdInline(x.part.title)}</h3>`;
    }
    const pr = ctx.progressOf(x.page.id) || {};
    const ents = (x.page.about || []).map(id => ctx.entityOf(id)).filter(Boolean);
    // a <div> rather than <a>: statements may contain [[ref]] links, and anchors cannot nest
    out += `<div class="review-item${pr.flag ? ' is-flag' : ''}${pr.ok ? ' is-ok' : ''}" role="link" tabindex="0" data-goto-page="${esc(x.page.id)}">` +
      `<div class="ri-title">${pr.ok ? '<span class="ri-ok">✓</span>' : ''}${pr.flag ? '<span class="ri-flag">⚑</span>' : ''}${mdInline(x.page.title)}</div>` +
      (x.page.takeaway ? `<div class="ri-take">${mdInline(x.page.takeaway)}</div>` : '') +
      ents.map(e => `<div class="ri-ent"><span class="claim-type type-${KIND_CLASS[e.kind] || 'rem'}">${esc(KIND_KO[e.kind] || e.kind)}</span> <div class="prose">${md(e.statement)}</div></div>`).join('') +
      `</div>`;
  }
  if (curPart >= 0) out += `</div>`;
  return out + `</div>`;
}
