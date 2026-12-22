// Math-quizlet V2 viewer — boot, routing (#/source/unit/page), page/rail/nav rendering, refs, marks.
import * as C from './content.js';
import * as local from './store/local.js';
import * as sync from './store/sync.js';
import { migrateUnitOnce, v1LastPos } from './store/legacy.js';
import { md, mdInline, escapeHtml as esc, setRefRenderer } from './render/markup.js';
import { pageHTML, reviewHTML } from './render/page.js';
import { chapterEightLinks } from './films/ch8-links.js';
import { mountFilms } from './films/player.js';
import { offerCoach } from "./coach/launch.js";
import { DEPTHS, step, sequence, inSequence } from './depth.js';
import * as ink from './ink/ink.js';
import * as tutor from './tutor/ui.js';
import { openModal, toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const S = {
  library: null, sources: new Map(),     // sid -> source.json
  sid: null, uid: null, unit: null, flat: [], i: 0, view: 'page',
  entities: new Map(),                    // id -> entity (current unit)
  depth: local.getPrefs().depth,
  back: [],                               // [{ hash, title }] jump-and-return stack
  vizCtrls: [],
};
if (!DEPTHS.includes(S.depth)) S.depth = 'study';

const hrefOf = (sid, uid, pid) => `#/${sid}/${uid}/${pid}`;
// progress/ink keys use keyAs when a unit was archived under a new id (e.g. ch2 → ch2-v1), so nothing recorded is lost
const keyUid = () => S.keyUid || S.uid;
const recordPid = () => S.oldPage || cur().page.id;
const pageKey = (pid) => local.pageKey(S.sid, keyUid(), pid);
const cur = () => S.flat[S.i];

function entityOf(id) {
  if (S.entities.has(id)) return S.entities.get(id);
  const idx = C.indexOf(S.sid);
  const e = idx && idx.entities[id];
  return e ? Object.assign({ id }, e) : null;
}

/* ------------------------------------------------------------ boot */

async function boot() {
  ink.init(() => (S.unit && cur() ? { sid: S.sid, uid: keyUid(), pid: recordPid(), partPageIds: cur().part.pages.map(p => p.id) } : null));
  tutor.init({
    current: () => (S.unit && cur() ? { sid: S.sid, unit: S.unit, source: S.sources.get(S.sid), flat: S.flat, index: S.i, entityOf, pageKey: pageKey(recordPid()) } : null),
    onSupplement: () => { if (S.view === 'page') renderPage(false); },
  });
  sync.start();
  wireStatic();
  renderState('loading', '학습 자료를 불러오는 중…');
  try {
    await sync.pullState();
    S.library = await C.loadLibrary();
    const srcs = await Promise.all(S.library.sources.map(s => C.loadSource(s.id)));
    srcs.forEach(s => S.sources.set(s.id, s));
    populateSelect();
  } catch (e) { return showLoadError(e); }
  window.addEventListener('hashchange', route);
  route();
}

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  return { sid: parts[0] || null, uid: parts[1] || null, pid: parts[2] || null };
}

async function route() {
  let { sid, uid, pid } = parseHash();
  if (!sid || !S.sources.has(sid)) {
    const target = await defaultTarget();
    if (!target) return renderState('empty', '등록된 학습 자료가 없습니다', 'content/library.json에 자료를 추가하세요.');
    location.replace(hrefOf(target.sid, target.uid, target.pid || ''));
    return;
  }
  const src = S.sources.get(sid);
  if (!src.units.length) return renderState('empty', '아직 단원이 없습니다', '이 자료는 등록만 되어 있습니다.');
  if (!uid || !src.units.some(u => u.id === uid)) uid = src.units[0].id;
  try {
    if (S.sid !== sid || S.uid !== uid) await openUnit(sid, uid);
  } catch (e) { return showLoadError(e); }
  const integrated=sid==='kim-gt' && uid==='ch8';
  $('depthSeg').hidden=integrated;
  $('reviewBtn').hidden=integrated;
  S.oldPage = integrated && Object.hasOwn(chapterEightLinks,pid) && !S.flat.some(x=>x.page.id===pid) ? pid : null;
  if (S.oldPage) pid=chapterEightLinks[S.oldPage].id;
  if (integrated && pid==='~review') {
    const last=local.getLastPos();
    const target=last?.source===sid && last.unit===uid && (S.flat.some(x=>x.page.id===last.page) || Object.hasOwn(chapterEightLinks,last.page))
      ? last.page : S.flat[0].page.id;
    location.replace(hrefOf(sid,uid,target));
    return;
  }
  if (pid === '~review') { S.view = 'review'; return renderReview(); }
  S.view = 'page';
  let i = pid ? S.flat.findIndex(x => x.page.id === pid) : -1;
  if (i < 0) i = 0;
  showPage(i);
}

async function defaultTarget() {
  const lp = local.getLastPos();
  if (lp && S.sources.has(lp.source)) return { sid: lp.source, uid: lp.unit, pid: lp.page };
  const v1 = v1LastPos();
  if (v1) {
    for (const [sid, src] of S.sources) {
      const uid = src.legacy && src.legacy[v1.topic];
      if (!uid) continue;
      try {
        const unit = await C.loadUnit(sid, uid);
        for (const part of unit.parts) for (const pg of part.pages) if (pg.legacy && pg.legacy.key === v1.key) return { sid, uid, pid: pg.id };
        return { sid, uid };
      } catch { /* fall through */ }
    }
  }
  const first = S.library.sources[0];
  if (!first) return null;
  return { sid: first.id, uid: S.sources.get(first.id).units[0].id };
}

async function openUnit(sid, uid) {
  renderState('loading', '불러오는 중…');
  const [unit] = await Promise.all([C.loadUnit(sid, uid), C.ensureIndex(sid)]);
  S.sid = sid; S.uid = uid; S.unit = unit;
  const meta = S.sources.get(sid).units.find(u => u.id === uid);
  S.keyUid = (meta && meta.keyAs) || uid;
  S.entities = new Map((unit.entities || []).map(e => [e.id, e]));
  S.flat = C.flatten(unit);
  $('unitSelect').value = `${sid}/${uid}`;
  migrateUnitOnce(sid, unit, S.keyUid);
  setRefRenderer((r) => {
    const res = C.resolveRef(r, S.sid, S.unit);
    const shown = r.label != null ? mdInline(r.label) : null;
    if (!res) return `<span class="ref ref-missing" title="찾을 수 없는 참조: ${esc(r.id)}">${shown || esc(r.id)}</span>`;
    const href = res.page ? hrefOf(res.sid, res.unit, res.page) : '#';
    return `<a class="ref ref-${res.kind}" href="${href}" data-ref="${esc((r.source ? r.source + ':' : '') + r.id)}">${shown || mdInline(res.title || r.id)}</a>`;
  });
  sync.pullInk(sid, S.keyUid).then(changed => { if (changed) ink.refresh(); });
}

/* ------------------------------------------------------------ page view */

function showPage(i) {
  S.i = Math.max(0, Math.min(S.flat.length - 1, i));
  const x = cur();
  const key = pageKey(x.page.id);
  const pr = local.getProgress(key);
  if (!pr || !pr.seen) local.updateProgress(key, { seen: true });
  local.setLastPos({ source: S.sid, unit: S.uid, page: recordPid() });
  renderPage(true);
  renderRail();
  tutor.onPageChange();
  document.title = `${stripMd(x.page.title)} · ${stripMd(S.unit.title)}`;
}

function stripMd(s) { return String(s || '').replace(/\$+([^$]*)\$+/g, '$1').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1'); }

// Chapter 8 always follows the complete page sequence. Preserve preferences for other units.
function pageDepth() {
  return S.sid==='kim-gt' && S.uid==='ch8' ? 'study' : S.depth;
}

function renderPage(turned) {
  const x = cur();
  if (!x) return;
  for (const c of S.vizCtrls) { try { c.destroy(); } catch {} }
  S.vizCtrls = [];
  const key = pageKey(x.page.id);
  const { html, figures } = pageHTML(x.page, {
    depth: pageDepth(), entityOf, supplements: local.getSupplements(pageKey(recordPid())), progress: local.getProgress(key) || {},
  });
  const banner = S.i === 0
    ? `<div class="unit-banner"><div class="chapter-eyebrow">${esc(sourceLine())}</div><h1 class="chapter-title">${mdInline(S.unit.title)}</h1>` +
      (S.unit.summary ? `<div class="chapter-goal prose">${md(S.unit.summary)}</div>` : '') +
      (S.unit.origin && S.unit.origin.kind === 'v1-migrated' ? `<p class="origin-note">V1 형식에서 옮긴 단원입니다(카드 한 장 = 한 페이지). V2 파이프라인으로 다시 만들면 교체됩니다.</p>` : '') + `</div>`
    : '';
  const outside = !inSequence(x.page, pageDepth()) ? `<span class="dc-off" title="현재 깊이(훑기)의 기본 순서에 없는 페이지">순서 밖</span>` : '';
  $('content').innerHTML =
    `<div class="deck">${banner}<div class="deck-context"><span class="dc-chapter">${mdInline(S.unit.title)}</span><span class="dc-sep">·</span>` +
    `<span class="dc-section">${mdInline(x.part.title)}</span>${outside}</div>` +
    `<article class="card page-card${turned && !reduced() ? ' is-turning' : ''}" data-page="${esc(x.page.id)}">${html}</article></div>`;
  updateNav();
  const card = $('content').querySelector('.card');
  const films = mountFilms(card, S.oldPage ? chapterEightLinks[S.oldPage].start : 0);
  if (films) S.vizCtrls.push(films);
  if (S.sid==="kim-gt" && S.uid==="ch8" && !S.oldPage) {
    const coach=offerCoach(card,x.page.id,tutor.open);
    if (coach) S.vizCtrls.push(coach);
  }
  mountFigures(card, figures);
  if (S.sid==='kim-gt' && S.uid==='ch8') addOldPageLinks(card,x.page.id);
  ink.attach(card);
  if (turned) window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
}

// Original ink uses page-relative coordinates. Keep old notes accessible
// without combining strokes drawn over different pages.
function addOldPageLinks(card,pid) {
  function link(id,text) {
    const p=document.createElement('p'), a=document.createElement('a');
    a.href=hrefOf(S.sid,S.uid,id);
    a.textContent=text;
    p.append(a);
    card.append(p);
  }
  if(S.oldPage) link(pid,'통합 페이지로 돌아가기');
  for(const [id,target] of Object.entries(chapterEightLinks)) {
    if(target.id!==pid || id===S.oldPage)continue;
    const key=pageKey(id);
    if(local.getPageStrokes(S.sid,keyUid(),id).length || local.getSupplements(key).length || local.getThread(key).length)
      link(id,'이전 필기와 대화 · '+target.title);
  }
}

function sourceLine() {
  const s = S.sources.get(S.sid);
  return s ? `${(s.authors || []).join(', ')} — ${s.title}`.toUpperCase() : '';
}

let vizMod = null;
async function mountFigures(card, figures) {
  if (!figures.length) return;
  try { vizMod = vizMod || await import('./viz/index.js'); }
  catch (e) { card.querySelectorAll('.viz-host').forEach(h => { h.innerHTML = '<div class="viz-error">그림 엔진을 불러오지 못했습니다</div>'; }); return; }
  card.querySelectorAll('.viz-host').forEach(h => {
    const spec = figures[+h.dataset.viz];
    try { S.vizCtrls.push(vizMod.mountViz(h, spec)); }
    catch (e) { console.error(e); h.innerHTML = '<div class="viz-error">그림을 그리지 못했습니다</div>'; }
  });
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------ review summary */

function renderReview() {
  for (const c of S.vizCtrls) { try { c.destroy(); } catch {} }
  S.vizCtrls = [];
  $('content').innerHTML = `<div class="deck">` + reviewHTML(S.unit, S.flat, {
    entityOf, progressOf: (pid) => local.getProgress(pageKey(pid)),
  }) + `</div>`;
  $('deckNav').hidden = true;
  ink.attach(null);
  $('reviewBtn').setAttribute('aria-pressed', 'true');
  $('reviewBtn').classList.add('is-on');
  renderRail();
  window.scrollTo(0, 0);
}

/* ------------------------------------------------------------ rail */

function renderRail() {
  const rail = $('rail');
  if (!S.unit) { rail.innerHTML = ''; return; }
  const prevScroll = (rail.querySelector('.rail-inner') || {}).scrollLeft || 0;
  let okAll = 0;
  const parts = S.unit.parts.map((part, pi) => {
    const pages = part.pages.map(pg => ({ pg, pr: local.getProgress(pageKey(pg.id)) || {} }));
    const ok = pages.filter(p => p.pr.ok).length;
    okAll += ok;
    const active = S.view === 'page' && cur() && cur().partIndex === pi;
    const list = active
      ? `<ol class="rail-pages">${pages.map(({ pg, pr }) => {
          const isCur = cur().page.id === pg.id;
          const cls = [isCur && 'cur', pr.seen && 'seen', pr.ok && 'ok', pr.flag && 'flag', !inSequence(pg, pageDepth()) && 'off'].filter(Boolean).join(' ');
          return `<li><button type="button" class="${cls}" data-goto-page="${esc(pg.id)}">${pr.ok ? '✓ ' : ''}${pr.flag ? '⚑ ' : ''}${mdInline(pg.title)}</button></li>`;
        }).join('')}</ol>`
      : '';
    return `<div class="rail-item${active ? ' active' : ''}${ok === pages.length ? ' complete' : ''}">` +
      `<button type="button" class="rail-item-nav" data-goto-part="${pi}"><span class="rail-num">${String(pi + 1).padStart(2, '0')}</span>` +
      `<span class="rail-label">${mdInline(part.title)}</span><span class="rail-count">${ok}/${pages.length}</span></button>${list}</div>`;
  }).join('');
  rail.innerHTML = `<div class="rail-inner"><div class="rail-title-row"><div class="rail-title">학습 흐름</div>` +
    `<div class="rail-progress"><b>${okAll}</b>/${S.flat.length} 이해</div></div><div class="rail-list">${parts}</div></div>`;
  const inner = rail.querySelector('.rail-inner');
  if (inner && prevScroll) inner.scrollLeft = prevScroll;
  const curBtn = rail.querySelector('.rail-pages .cur');
  if (curBtn && matchMedia('(min-width: 961px)').matches) curBtn.scrollIntoView({ block: 'nearest' });
}

/* ------------------------------------------------------------ navigation */

function nextUnit() {
  const src = S.sources.get(S.sid);
  const k = src.units.findIndex(u => u.id === S.uid);
  return src.units[k + 1] || null;
}

function updateNav() {
  const nav = $('deckNav');
  nav.hidden = false;
  $('reviewBtn').setAttribute('aria-pressed', 'false');
  $('reviewBtn').classList.remove('is-on');
  const seq = sequence(S.flat, pageDepth());
  let pos = seq.indexOf(S.i);
  if (pos < 0) pos = seq.filter(j => j < S.i).length - 0.5;
  const n = seq.length;
  $('deckCount').innerHTML = `<b>${Math.floor(pos) + 1}</b> / ${n}`;
  const pct = n ? ((pos + 1) / n) * 100 : 0;
  $('deckFill').style.width = pct + '%';
  $('deckThumb').style.left = pct + '%';
  $('deckBar').setAttribute('aria-valuemax', n);
  $('deckBar').setAttribute('aria-valuenow', Math.floor(pos) + 1);
  const prev = step(S.flat, S.i, -1, pageDepth()), next = step(S.flat, S.i, 1, pageDepth());
  $('navPrev').disabled = prev < 0;
  const nu = next < 0 ? nextUnit() : null;
  $('navNext').disabled = next < 0 && !nu;
  $('navNextLabel').textContent = next >= 0 ? (S.flat[next].partIndex !== cur().partIndex ? '다음 묶음' : '다음') : (nu ? '다음 단원' : '끝');
}

function go(dir) {
  const j = step(S.flat, S.i, dir, pageDepth());
  if (j >= 0) return navigate(S.flat[j].page.id);
  if (dir > 0) { const nu = nextUnit(); if (nu) location.hash = hrefOf(S.sid, nu.id, ''); }
}
function navigate(pid) { location.hash = hrefOf(S.sid, S.uid, pid); }

/* ------------------------------------------------------------ refs: peek + jump-and-return */

function showPeek(a) {
  const r = parseRefAttr(a.dataset.ref);
  const res = C.resolveRef(r, S.sid, S.unit);
  const peek = $('peek');
  if (!res) return;
  const e = res.entity;
  const body = e
    ? `<div class="peek-top"><span class="claim-type type-${C.KIND_CLASS[e.kind] || 'rem'}">${esc(C.KIND_KO[e.kind] || e.kind)}</span> <b>${mdInline(res.title)}</b></div><div class="prose peek-body">${md(e.statement || '')}</div>`
    : `<div class="peek-top"><b>${mdInline(res.title)}</b></div>`;
  const where = res.unit !== S.uid || res.sid !== S.sid ? `<div class="muted peek-where">${esc(res.sid)} / ${esc(res.unit)}</div>` : '';
  peek.innerHTML = body + where +
    `<div class="peek-actions">${res.page ? `<button type="button" class="btn" data-peek-go="${esc(hrefOf(res.sid, res.unit, res.page))}">이 내용으로 이동 →</button>` : ''}` +
    `<button type="button" class="btn ghost" data-peek-close>닫기</button></div>`;
  peek.hidden = false;
  const rect = a.getBoundingClientRect();
  const w = Math.min(460, window.innerWidth - 16);
  peek.style.width = w + 'px';
  peek.style.left = Math.min(Math.max(8, rect.left), window.innerWidth - w - 8) + 'px';
  const below = rect.bottom + 8, h = peek.offsetHeight;
  peek.style.top = (below + h < window.innerHeight - 70 ? below : Math.max(8, rect.top - h - 8)) + 'px';
}
function parseRefAttr(s) { const k = s.indexOf(':'); return k > 0 ? { source: s.slice(0, k), id: s.slice(k + 1) } : { source: null, id: s }; }
function hidePeek() { const p = $('peek'); if (p) p.hidden = true; }

function jump(hash) {
  const x = cur();
  if (x) S.back.push({ hash: hrefOf(S.sid, S.uid, x.page.id), title: stripMd(x.page.title) });
  renderBackChip();
  location.hash = hash;
}
function renderBackChip() {
  const chip = $('backChip');
  const top = S.back[S.back.length - 1];
  chip.hidden = !top;
  if (top) chip.innerHTML = `← 돌아가기 <span>${esc(top.title.length > 28 ? top.title.slice(0, 27) + '…' : top.title)}</span>`;
}

/* ------------------------------------------------------------ select, depth, settings */

function populateSelect() {
  const sel = $('unitSelect');
  sel.innerHTML = S.library.sources.map(s => {
    const src = S.sources.get(s.id);
    if (!src) return '';
    const label = `${s.group ? s.group + ' · ' : ''}${src.title}${src.authors ? ' — ' + src.authors.map(a => a.split(' ').pop()).join(', ') : ''}`;
    return `<optgroup label="${esc(label)}">` + src.units.map(u =>
      `<option value="${esc(s.id + '/' + u.id)}">${esc(stripMd(u.title))}${u.status !== 'complete' ? ' (작성 중)' : ''}</option>`).join('') + `</optgroup>`;
  }).join('');
}

function setDepth(d) {
  S.depth = d;
  local.setPref('depth', d);
  document.querySelectorAll('#depthSeg [data-depth]').forEach(b => { const on = b.dataset.depth === d; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
  if (S.unit && S.view === 'page') { renderPage(false); renderRail(); }
}

function openSyncSettings() {
  openModal(
    `<div class="modal-title">기기 간 동기화 (GitHub)</div>` +
    `<p class="modal-desc">진도(봤음·이해함·다시 보기), 마지막 위치, 튜터 보충, 필기를 이 저장소의 <code>progress-state</code> 브랜치에 저장해 다른 기기에서도 이어 봅니다. ` +
    `기기마다 바뀐 항목만 합쳐지므로 한 기기가 다른 기기의 기록을 덮어쓰지 않습니다. 읽기는 토큰 없이도 되고, 저장에만 토큰이 필요합니다.</p>` +
    `<p class="modal-warn">GitHub → Settings → Developer settings → Fine-grained tokens에서 <b>이 저장소 하나</b>, 권한은 <b>Contents: Read and write</b>만 준 토큰을 만드세요. ` +
    `토큰은 이 브라우저에만 저장됩니다. ⚠ 저장소가 공개라 동기화된 기록(필기·튜터 보충 포함)도 공개됩니다.</p>` +
    `<input type="password" class="modal-input" id="ghTok" placeholder="github_pat_…" autocomplete="off" spellcheck="false" value="${esc(sync.getToken())}">` +
    `<div class="modal-actions"><button type="button" class="btn ghost" id="ghOff">연결 해제</button><button type="button" class="btn ghost" data-close>닫기</button><button type="button" class="btn" id="ghSave">저장</button></div>` +
    `<div class="modal-status" id="ghStatus"></div>`,
    (m, closeModal) => {
      const st = (t, c) => { const s = m.querySelector('#ghStatus'); s.textContent = t; s.className = 'modal-status ' + (c || ''); };
      m.querySelector('#ghOff').addEventListener('click', () => { sync.setToken(''); m.querySelector('#ghTok').value = ''; st('연결을 해제했습니다. 이 브라우저에만 저장됩니다.', 'ok'); });
      m.querySelector('#ghSave').addEventListener('click', async () => {
        const t = m.querySelector('#ghTok').value.trim();
        if (!t) return st('토큰을 입력하세요.', 'err');
        st('확인 중…');
        try { await sync.testToken(t); sync.setToken(t); st('연결했습니다. 이후 변경 사항이 자동으로 저장됩니다.', 'ok'); setTimeout(closeModal, 900); }
        catch { st('토큰을 확인하지 못했습니다 — 권한(Contents: Read and write)과 저장소를 확인하세요.', 'err'); }
      });
    });
}

/* ------------------------------------------------------------ events */

function wireStatic() {
  $('unitSelect').addEventListener('change', (e) => { const [sid, uid] = e.target.value.split('/'); location.hash = hrefOf(sid, uid, ''); });
  document.querySelectorAll('#depthSeg [data-depth]').forEach(b => b.addEventListener('click', () => setDepth(b.dataset.depth)));
  setDepth(S.depth);
  $('reviewBtn').addEventListener('click', () => {
    if (!S.unit) return;
    location.hash = S.view === 'review' ? hrefOf(S.sid, S.uid, cur() ? cur().page.id : '') : hrefOf(S.sid, S.uid, '~review');
  });
  $('syncBtn').addEventListener('click', openSyncSettings);
  sync.onStatus((s) => { const b = $('syncBtn'); b.classList.toggle('is-on', s === 'ok' || s === 'idle'); b.classList.toggle('is-err', s === 'err'); });
  $('navPrev').addEventListener('click', () => go(-1));
  $('navNext').addEventListener('click', () => go(1));
  $('backChip').addEventListener('click', () => { const top = S.back.pop(); renderBackChip(); if (top) location.hash = top.hash; });

  // seek bar
  const bar = $('deckBar');
  let scrubbing = false, raf = 0;
  const seekTo = (ev) => {
    const seq = sequence(S.flat, pageDepth());
    if (!seq.length) return;
    const r = bar.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / (r.width || 1)));
    const j = seq[Math.round(f * (seq.length - 1))];
    if (j !== S.i) navigate(S.flat[j].page.id);
  };
  bar.addEventListener('pointerdown', (ev) => { scrubbing = true; bar.classList.add('is-scrubbing'); bar.setPointerCapture(ev.pointerId); seekTo(ev); });
  bar.addEventListener('pointermove', (ev) => { if (scrubbing && !raf) raf = requestAnimationFrame(() => { raf = 0; seekTo(ev); }); });
  const stop = () => { scrubbing = false; bar.classList.remove('is-scrubbing'); };
  bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop);

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { hidePeek(); return; }
    if (ev.metaKey || ev.ctrlKey || ev.altKey || $('deckNav').hidden) return;
    const tag = (ev.target && ev.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (ev.target && ev.target.isContentEditable)) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); }
  });

  document.addEventListener('click', (ev) => {
    const t = ev.target;
    const ref = t.closest('a.ref');
    if (ref) { ev.preventDefault(); showPeek(ref); return; }
    const pg = t.closest('[data-peek-go]');
    if (pg) { hidePeek(); jump(pg.dataset.peekGo); return; }
    if (t.closest('[data-peek-close]') || ($('peek') && !$('peek').hidden && !t.closest('#peek'))) hidePeek();

    const f = t.closest('[data-fold]');
    if (f) {
      const col = f.nextElementSibling;
      const open = col.classList.toggle('open');
      f.classList.toggle('is-open', open); f.setAttribute('aria-expanded', String(open));
      return;
    }
    const tog = t.closest('[data-action="toggle"]');
    if (tog) {
      const el = document.getElementById(tog.dataset.target);
      if (!el) return;
      const open = el.classList.toggle('open');
      tog.classList.toggle('is-open', open);
      tog.textContent = open ? tog.dataset.less : tog.dataset.more;
      return;
    }
    const mk = t.closest('[data-mark]');
    if (mk && cur()) {
      const key = pageKey(cur().page.id), k = mk.dataset.mark, pr = local.getProgress(key) || {};
      local.updateProgress(key, { [k]: !pr[k] });
      mk.classList.toggle('is-on', !pr[k]); mk.setAttribute('aria-pressed', String(!pr[k]));
      renderRail();
      return;
    }
    const gr = t.closest('[data-grade-val]');
    if (gr && cur()) {
      const box = gr.closest('[data-grade]'), key = pageKey(cur().page.id), pr = local.getProgress(key) || {};
      local.updateProgress(key, { qa: Object.assign({}, pr.qa, { [box.dataset.grade]: gr.dataset.gradeVal }) });
      box.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-on', c === gr));
      return;
    }
    const ask = t.closest('[data-ask]');
    if (ask) {
      const blk = ask.closest('[data-block]');
      tutor.open({ text: tutor.blockText(blk).slice(0, 2000), blockId: blk.dataset.block });
      return;
    }
    const sd = t.closest('[data-supp-del]');
    if (sd && cur()) {
      if (confirm('이 보충을 삭제할까요?')) { local.removeSupplement(pageKey(recordPid()), sd.dataset.suppDel); renderPage(false); }
      return;
    }
    const gp = t.closest('[data-goto-page]');
    if (gp) { navigate(gp.dataset.gotoPage); return; }
    const gpart = t.closest('[data-goto-part]');
    if (gpart) {
      const part = S.unit.parts[+gpart.dataset.gotoPart];
      const first = part.pages.find(p => inSequence(p, pageDepth())) || part.pages[0];
      navigate(first.id);
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-goto-page]')) navigate(ev.target.dataset.gotoPage);
  });
}

/* ------------------------------------------------------------ states */

function renderState(kind, title, msg) {
  $('deckNav').hidden = true;
  $('content').innerHTML = `<div class="state state-${kind}"><div class="state-title">${esc(title)}</div>${msg ? `<div class="state-msg">${msg}</div>` : ''}</div>`;
}
function showLoadError(e) {
  const isFile = location.protocol === 'file:';
  renderState('error', '불러오기에 실패했어요', isFile
    ? '<code>file://</code>로 직접 열면 브라우저가 JSON을 막습니다. 저장소 폴더에서 <code>npm run serve</code>(또는 <code>py -m http.server 8080</code>)를 실행한 뒤 <code>http://localhost:8080</code>으로 여세요.'
    : `데이터를 불러오지 못했습니다 (<code>${esc(String(e && e.message || e))}</code>).`);
  console.error(e);
}

boot();
