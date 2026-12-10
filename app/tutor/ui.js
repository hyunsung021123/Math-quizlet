// Tutor UI: selection → ask bar → side panel (desktop) / bottom sheet (mobile), streaming answers,
// follow-ups, "save to page" (supplement) and settings. Context building is in shared/tutor-context.js.
import { md, mdInline, escapeHtml as esc } from '../render/markup.js';
import { INTENTS, buildTutorMessages, asSinglePrompt, normalizeMath } from '../../shared/tutor-context.js';
import { PRESETS, getConfig, saveConfig, activeProvider, streamChat } from './providers.js';
import * as local from '../store/local.js';
import { openModal, toast } from '../ui.js';

let host = null;          // { current() -> {sid, unit, source, flat, index, entityOf, pageKey}, onSupplement() }
let pending = null;       // { text, blockId } attached to the next question
let busy = null;          // AbortController while streaming
const panel = () => document.getElementById('tutorPanel');
const bar = () => document.getElementById('askBar');

/* ---------------- selection → text (KaTeX back to its LaTeX source) ---------------- */

function selectionInfo() {
  const s = window.getSelection();
  if (!s || s.isCollapsed || !s.rangeCount) return null;
  const range = s.getRangeAt(0);
  const card = document.querySelector('#content .card');
  if (!card || !card.contains(range.commonAncestorContainer)) return null;
  const text = rangeText(range);
  if (!text || text.length < 2) return null;
  const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  const blk = startEl && startEl.closest('[data-block]');
  return { text: text.slice(0, 2000), blockId: blk ? blk.dataset.block : null, rect: range.getBoundingClientRect() };
}

function rangeText(range) {
  const r = range.cloneRange();
  const k = (n) => { const el = n.nodeType === 1 ? n : n.parentElement; return el && el.closest('.katex'); };
  const ks = k(r.startContainer), ke = k(r.endContainer);
  if (ks) r.setStartBefore(ks);
  if (ke) r.setEndAfter(ke);
  const frag = r.cloneContents();
  frag.querySelectorAll('.katex').forEach(el => {
    const ann = el.querySelector('annotation[encoding="application/x-tex"]');
    const disp = !!el.closest('.katex-display');
    el.replaceWith(document.createTextNode(ann ? (disp ? `$$${ann.textContent}$$` : `$${ann.textContent}$`) : el.textContent));
  });
  frag.querySelectorAll('button, .blk-ask, canvas, svg').forEach(el => el.remove());
  const div = document.createElement('div');
  div.appendChild(frag);
  return div.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function blockText(blockEl) {
  const r = document.createRange();
  r.selectNodeContents(blockEl);
  return rangeText(r);
}

/* ---------------- ask bar ---------------- */

function showBar(info) {
  const b = bar();
  b.innerHTML = Object.entries(INTENTS).map(([k, v]) => `<button type="button" data-intent="${k}">${esc(v.label)}</button>`).join('') +
    `<button type="button" data-intent="free" title="직접 질문 쓰기">✎ 질문</button>`;
  b.hidden = false;
  const touch = matchMedia('(pointer: coarse)').matches;
  const bw = b.offsetWidth, bh = b.offsetHeight;
  let top = touch || info.rect.top < 90 ? info.rect.bottom + 10 : info.rect.top - bh - 10;
  top = Math.min(Math.max(8, top), window.innerHeight - bh - 8);
  const left = Math.min(Math.max(8, info.rect.left + info.rect.width / 2 - bw / 2), window.innerWidth - bw - 8);
  b.style.top = top + 'px'; b.style.left = left + 'px';
  b.onpointerdown = (e) => e.preventDefault();   // keep the selection alive while clicking
  b.onclick = (e) => {
    const btn = e.target.closest('[data-intent]');
    if (!btn) return;
    pending = { text: info.text, blockId: info.blockId };
    hideBar();
    window.getSelection().removeAllRanges();
    open();
    if (btn.dataset.intent === 'free') focusInput(); else ask(btn.dataset.intent);
  };
}
function hideBar() { const b = bar(); if (b) b.hidden = true; }

function watchSelection() {
  let t = null;
  const check = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (document.body.classList.contains('ink-drawing')) return hideBar();
      const info = selectionInfo();
      if (info) showBar(info); else hideBar();
    }, 220);
  };
  document.addEventListener('selectionchange', check);
  window.addEventListener('scroll', () => { if (!bar().hidden) hideBar(); }, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bar().hidden) hideBar(); });
  document.addEventListener('pointerdown', (e) => { if (!bar().hidden && !bar().contains(e.target)) hideBar(); });
}

/* ---------------- panel ---------------- */

function threadKey() { const c = host.current(); return c ? c.pageKey : null; }

function renderPanel() {
  const p = panel();
  const prov = activeProvider();
  const thread = threadKey() ? local.getThread(threadKey()) : [];
  const msgs = thread.map((m, i) => m.role === 'user'
    ? `<div class="tp-msg user">${m.sel ? `<blockquote>${mdInline(m.sel.length > 260 ? m.sel.slice(0, 259) + '…' : m.sel)}</blockquote>` : ''}<div>${esc(m.label || m.content)}</div></div>`
    : `<div class="tp-msg bot" data-i="${i}"><div class="prose">${md(normalizeMath(m.content))}</div>` +
      `<div class="tp-actions"><button type="button" data-save="${i}">페이지에 저장</button><button type="button" data-copy="${i}">복사</button></div></div>`).join('');
  const empty = !prov
    ? `<div class="tp-empty"><p>튜터 공급자가 아직 설정되지 않았습니다. 무료로 쓸 수 있는 공급자(Groq·Gemini 무료 키, PC의 Ollama 등)를 하나 연결하세요.</p>` +
      `<button type="button" class="btn" data-settings>공급자 설정</button>` +
      `<p class="muted">설정 없이도 <b>맥락 포함 프롬프트 복사</b>로 다른 채팅 서비스에 붙여 넣을 수 있습니다.</p></div>`
    : (thread.length ? '' : `<div class="tp-empty muted">페이지의 문장이나 수식을 선택하거나, 블록 오른쪽 위의 <b>?</b>를 누르거나, 아래에서 바로 물어보세요. 이 페이지의 학습 맥락이 자동으로 함께 전달됩니다.</div>`);
  p.innerHTML =
    `<div class="tp-head"><div class="tp-grip" data-grip></div><div class="tp-title">AI 튜터</div>` +
    `<button type="button" class="tp-prov" data-settings title="공급자 설정">${esc(prov ? prov.name.split(' (')[0] + ' · ' + prov.model : '설정 필요')}</button>` +
    (thread.length ? `<button type="button" class="tp-icon" data-clear title="이 페이지 대화 지우기">비우기</button>` : '') +
    `<button type="button" class="tp-icon" data-close-panel aria-label="닫기">✕</button></div>` +
    `<div class="tp-body" id="tpBody">${empty}${msgs}</div>` +
    `<div class="tp-foot">` +
    (pending ? `<div class="tp-sel"><span>선택:</span><div>${mdInline(pending.text.length > 160 ? pending.text.slice(0, 159) + '…' : pending.text)}</div><button type="button" data-unsel aria-label="선택 해제">✕</button></div>` : '') +
    `<div class="tp-chips">${Object.entries(INTENTS).map(([k, v]) => `<button type="button" data-intent="${k}">${esc(v.label)}</button>`).join('')}` +
    `<button type="button" data-copyprompt title="이 질문을 맥락과 함께 클립보드로 복사">프롬프트 복사</button></div>` +
    `<div class="tp-input"><textarea id="tpText" rows="2" placeholder="자유롭게 질문 (Enter 보내기 · Shift+Enter 줄바꿈)"></textarea>` +
    `<button type="button" class="btn" id="tpSend">${busy ? '중지' : '보내기'}</button></div></div>`;
  const body = p.querySelector('#tpBody');
  body.scrollTop = body.scrollHeight;
}

function focusInput() { const t = document.getElementById('tpText'); if (t) t.focus(); }

export function open(selection) {
  if (selection) pending = selection;
  panel().hidden = false;
  document.body.classList.add('tutor-open');
  renderPanel();
}
export function close() { panel().hidden = true; document.body.classList.remove('tutor-open'); }
export function onPageChange() { if (!panel().hidden) { pending = null; renderPanel(); } }

async function ask(intent, question) {
  const c = host.current();
  if (!c) return;
  const prov = activeProvider();
  const key = c.pageKey;
  const thread = local.getThread(key);
  const history = thread.map(m => ({ role: m.role, content: m.content }));
  const { messages, ask: askText } = buildTutorMessages({
    unit: c.unit, source: c.source, flat: c.flat, index: c.index, entityOf: c.entityOf,
    selection: pending, intent, question, history,
  });
  if (!prov) {
    await copyText(asSinglePrompt(messages));
    toast('공급자가 없어 맥락 포함 프롬프트를 복사했습니다 — 다른 채팅에 붙여 넣으세요');
    return;
  }
  const label = intent && INTENTS[intent] ? INTENTS[intent].label + (question ? ' — ' + question : '') : question;
  thread.push({ role: 'user', content: askText, label, sel: pending ? pending.text : null, blockId: pending ? pending.blockId : null, t: Date.now() });
  local.setThread(key, thread);
  const askedBlock = pending ? pending.blockId : null;
  pending = null;
  busy = new AbortController();
  renderPanel();

  const body = document.getElementById('tpBody');
  const bubble = document.createElement('div');
  bubble.className = 'tp-msg bot streaming';
  bubble.innerHTML = `<div class="prose"><span class="tp-wait">생각 중…</span></div>`;
  body.appendChild(bubble);
  body.scrollTop = body.scrollHeight;
  let text = '', raf = 0;
  const paint = () => { raf = 0; bubble.firstChild.innerHTML = md(normalizeMath(text)); const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 120; if (nearBottom) body.scrollTop = body.scrollHeight; };
  const started = performance.now();
  try {
    text = await streamChat(prov, messages, {
      signal: busy.signal,
      onDelta: (d) => { text += d; if (!raf) raf = requestAnimationFrame(paint); },
      onThinking: () => { if (!text) bubble.querySelector('.tp-wait') && (bubble.querySelector('.tp-wait').textContent = '추론 중…'); },
    }) || text;
    const t2 = local.getThread(key);
    t2.push({ role: 'assistant', content: normalizeMath(text), blockId: askedBlock, ms: Math.round(performance.now() - started), t: Date.now(), provider: prov.id + ':' + prov.model });
    local.setThread(key, t2);
  } catch (e) {
    if (e.name === 'AbortError') {
      if (text) { const t2 = local.getThread(key); t2.push({ role: 'assistant', content: text + '\n\n*(중지됨)*', t: Date.now() }); local.setThread(key, t2); }
    } else {
      bubble.classList.add('error');
      bubble.firstChild.innerHTML = `<p>${esc(e.message || String(e))}</p>`;
      busy = null;
      return;
    }
  }
  busy = null;
  if (threadKey() === key) renderPanel();
}

async function copyText(s) {
  try { await navigator.clipboard.writeText(s); }
  catch { const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
}

/* ---------------- settings ---------------- */

export function openSettings() {
  const cfg = getConfig();
  let sel = cfg.active || 'groq';
  const form = () => {
    const pr = PRESETS.find(p => p.id === sel), v = cfg.providers[sel];
    return `<div class="field"><label>주소 (base URL)</label><input id="tsURL" value="${esc(v.baseURL)}" spellcheck="false"></div>` +
      `<div class="field"><label>모델</label><input id="tsModel" value="${esc(v.model)}" spellcheck="false"></div>` +
      `<div class="field"><label>키 / 토큰${pr.needsKey ? '' : ' (선택)'}</label><input id="tsKey" type="password" value="${esc(v.key)}" autocomplete="off" spellcheck="false" placeholder="${pr.keyURL ? '발급: ' + esc(pr.keyURL) : ''}"></div>` +
      `<div class="field"><label>추가 요청 필드 (JSON)</label><input id="tsExtra" value="${esc(JSON.stringify(v.extra || {}))}" spellcheck="false"></div>` +
      `<p class="muted">${esc(pr.note || '')}${pr.keyURL ? ` <a href="${esc(pr.keyURL)}" target="_blank" rel="noopener">키 발급 페이지</a>` : ''}</p>`;
  };
  openModal(
    `<div class="modal-title">튜터 공급자</div>` +
    `<p class="modal-desc">키는 이 브라우저에만 저장되고 그 공급자에게만 전송됩니다(동기화되지 않음). 결제가 연결되지 않은 무료 키를 쓰세요. 비교·설정 방법은 저장소의 <code>docs/v2/tutor.md</code>.</p>` +
    `<div class="prov-list">${PRESETS.map(p => `<label class="prov-item"><input type="radio" name="prov" value="${p.id}"${p.id === sel ? ' checked' : ''}> ${esc(p.name)}</label>`).join('')}</div>` +
    `<div id="tsForm">${form()}</div><div class="modal-status" id="tsStatus"></div>` +
    `<div class="modal-actions"><button type="button" class="btn ghost" id="tsTest">연결 테스트</button><button type="button" class="btn ghost" data-close>닫기</button><button type="button" class="btn" id="tsSave">저장하고 사용</button></div>`,
    (m, closeModal) => {
      const status = (t, cls) => { const s = m.querySelector('#tsStatus'); s.textContent = t; s.className = 'modal-status ' + (cls || ''); };
      const collect = () => {
        let extra = {};
        try { extra = JSON.parse(m.querySelector('#tsExtra').value || '{}'); } catch { status('추가 요청 필드가 올바른 JSON이 아닙니다', 'err'); return null; }
        cfg.providers[sel] = { baseURL: m.querySelector('#tsURL').value.trim(), model: m.querySelector('#tsModel').value.trim(), key: m.querySelector('#tsKey').value.trim(), extra };
        return cfg.providers[sel];
      };
      m.querySelectorAll('input[name=prov]').forEach(r => r.addEventListener('change', () => { collect(); sel = r.value; m.querySelector('#tsForm').innerHTML = form(); status(''); }));
      m.querySelector('#tsSave').addEventListener('click', () => { if (!collect()) return; cfg.active = sel; saveConfig(cfg); closeModal(); renderPanel(); toast('튜터 공급자를 저장했습니다'); });
      m.querySelector('#tsTest').addEventListener('click', async () => {
        const v = collect(); if (!v) return;
        status('테스트 중…');
        const t0 = performance.now();
        try {
          const out = await streamChat(v, [{ role: 'user', content: '정수 2+3의 값을 숫자 하나로만 답하세요.' }], {});
          status(`응답 "${out.trim().slice(0, 40)}" · ${((performance.now() - t0) / 1000).toFixed(1)}초`, 'ok');
        } catch (e) { status(e.message || String(e), 'err'); }
      });
    });
}

/* ---------------- wiring ---------------- */

export function init(h) {
  host = h;
  watchSelection();
  document.getElementById('tutorBtn').addEventListener('click', () => (panel().hidden ? open() : close()));
  const p = panel();
  p.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-close-panel]')) return close();
    if (t.closest('[data-settings]')) return openSettings();
    if (t.closest('[data-unsel]')) { pending = null; return renderPanel(); }
    if (t.closest('[data-clear]')) { if (confirm('이 페이지의 튜터 대화를 지울까요? (페이지에 저장한 보충은 남습니다)')) { local.setThread(threadKey(), []); renderPanel(); } return; }
    const chip = t.closest('[data-intent]');
    if (chip) { if (busy) return; const q = document.getElementById('tpText').value; document.getElementById('tpText').value = ''; return ask(chip.dataset.intent, q); }
    if (t.closest('#tpSend')) {
      if (busy) { busy.abort(); return; }
      const q = document.getElementById('tpText').value.trim();
      if (!q) return;
      document.getElementById('tpText').value = '';
      return ask('free', q);
    }
    if (t.closest('[data-copyprompt]')) {
      const c = host.current(); if (!c) return;
      const q = document.getElementById('tpText').value.trim();
      const { messages } = buildTutorMessages({ unit: c.unit, source: c.source, flat: c.flat, index: c.index, entityOf: c.entityOf, selection: pending, intent: q ? 'free' : 'why', question: q, history: local.getThread(c.pageKey) });
      await copyText(asSinglePrompt(messages));
      return toast('맥락 포함 프롬프트를 복사했습니다');
    }
    const sv = t.closest('[data-save]');
    if (sv) {
      const thread = local.getThread(threadKey());
      const i = +sv.dataset.save, ans = thread[i];
      const q = thread.slice(0, i).reverse().find(m => m.role === 'user');
      local.addSupplement(threadKey(), { after: ans.blockId || (q && q.blockId) || null, md: normalizeMath(ans.content), question: q ? (q.label || q.content).slice(0, 300) : '' });
      host.onSupplement();
      return toast('이 페이지에 보충으로 저장했습니다(미검증 표시)');
    }
    const cp = t.closest('[data-copy]');
    if (cp) { await copyText(local.getThread(threadKey())[+cp.dataset.copy].content); return toast('복사했습니다'); }
  });
  p.addEventListener('keydown', (e) => {
    if (e.target.id === 'tpText' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); document.getElementById('tpSend').click(); }
  });
  // drag the grip to resize the bottom sheet on phones/tablets
  let drag = null;
  p.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-grip]')) { drag = { y: e.clientY, h: p.offsetHeight }; p.setPointerCapture(e.pointerId); } });
  p.addEventListener('pointermove', (e) => { if (drag) p.style.height = Math.min(window.innerHeight * 0.94, Math.max(200, drag.h + drag.y - e.clientY)) + 'px'; });
  p.addEventListener('pointerup', () => { drag = null; });
}
