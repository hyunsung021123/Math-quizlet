// app/viz/index.js — the visualization engine's entry point (authoring reference: docs/v2/viz.md).
//
//   mountViz(container, viz, opts?) -> { destroy(), goTo(k), get frame() }
//   VIZ_KINDS
//
// Renders the drawing plus, when the spec has them: frame stepping (◀ k/N ▶ + the frame caption via md()),
// side-by-side comparison (`compare`), control widgets (slider / toggle / "새 예제"), 3D rotation by drag,
// draggable points. Kind renderers (app/viz/kinds/*.js) are pure functions spec+state → SVG/HTML strings
// built from escaped text; label text goes through md()/mdInline()/mathHtml() (escaped + KaTeX).
// The page renders figure.caption / figure.explains — mountViz never renders viz.caption.
// opts: { onFrame(k) } called after the shown frame changes.
import { mdInline, md, mathHtml } from '../render/markup.js';
import { mountPlayback } from './playback.js';
import { VIZ_KINDS, LIMITS } from '../../shared/viz-spec.js';
import { buildLegacySVG } from './legacy.js';
import { resolveState, COMPASS } from './core.js';
import { seedOf } from './geom.js';
import { makeScope, interpolate, formatNumber } from './expr.js';
import * as graph from './kinds/graph.js';
import * as plane from './kinds/plane.js';
import * as space from './kinds/space.js';
import * as matrix from './kinds/matrix.js';
import * as cd from './kinds/cd.js';
import * as formula from './kinds/formula.js';
import { sandboxInit, sandboxHeight, SANDBOX_PAGE, SANDBOX_HEIGHT } from './kinds/sandbox.js';

export { VIZ_KINDS };
export const KIND_RENDERERS = { graph, plane, space, matrix, cd, formula };

let UID = 0;
const MAX_FIG_HEIGHT = 460; // CSS px
const raf = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 16));
const caf = (h) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(h) : clearTimeout(h));

function h(tag, cls, attrs) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
function button(cls, html, label) {
  const b = h('button', 'vz-btn' + (cls ? ' ' + cls : ''), { type: 'button' });
  b.innerHTML = html; // html is static markup or mdInline() output
  if (label) b.setAttribute('aria-label', label);
  return b;
}

export function mountViz(container, viz, opts = {}) {
  container.textContent = '';
  const root = h('div', 'vz', { role: 'group' });
  container.appendChild(root);
  const cleanups = [];
  const api = {
    frame: 0,
    goTo() {},
    destroy() {
      for (const f of cleanups.splice(0)) { try { f(); } catch (e) { /* ignore */ } }
      root.remove();
    },
  };
  if (!viz || typeof viz !== 'object' || !VIZ_KINDS.includes(viz.kind)) {
    showError(root, '그림을 표시할 수 없습니다(알 수 없는 시각화 종류)');
    return api;
  }
  root.classList.add('vz-kind-' + viz.kind);
  try {
    if (viz.kind === 'legacy') mountLegacy(root, viz);
    else if (viz.kind === 'sandbox') mountSandbox(root, viz, cleanups);
    else mountScene(root, viz, KIND_RENDERERS[viz.kind], cleanups, api, opts);
  } catch (e) {
    root.textContent = '';
    showError(root, '그림을 그릴 수 없습니다');
    if (typeof console !== 'undefined') console.error('[viz]', e);
  }
  return api;
}

function showError(root, msg) {
  const d = h('div', 'vz-error');
  d.textContent = msg;
  root.appendChild(d);
}

/* ---------- legacy (V1) ---------- */
function mountLegacy(root, viz) {
  const stage = h('div', 'vz-stage vz-legacy');
  stage.innerHTML = buildLegacySVG(viz); // V1 renderer: numbers + escaped text only
  const vb = stage.firstElementChild && stage.firstElementChild.viewBox && stage.firstElementChild.viewBox.baseVal;
  if (vb && vb.width > 0 && vb.height > 0) stage.style.maxWidth = Math.round(Math.min(vb.width / vb.height * MAX_FIG_HEIGHT, vb.width * 1.6)) + 'px';
  root.appendChild(stage);
}

/* ---------- sandbox ---------- */
function mountSandbox(root, viz, cleanups) {
  if (typeof viz.code !== 'string' || !viz.code.trim() || viz.code.length > LIMITS.sandboxCode) {
    showError(root, '사용자 정의 그림 코드가 없거나 너무 깁니다');
    return;
  }
  let rand = Math.floor(Math.random() * 1e12).toString(36);
  try { rand = Array.from(crypto.getRandomValues(new Uint32Array(2)), (x) => x.toString(36)).join(''); } catch (e) { /* keep */ }
  const nonce = 'mq' + (++UID) + '-' + rand;
  const frame = h('iframe', 'vz-sandbox-frame', {
    sandbox: 'allow-scripts', // NEVER add allow-same-origin: the opaque origin is what isolates the code
    referrerpolicy: 'no-referrer',
    loading: 'lazy',
    title: typeof viz.title === 'string' ? viz.title : '사용자 정의 그림',
  });
  frame.style.height = sandboxHeight(viz) + 'px';
  const stage = h('div', 'vz-stage vz-sandbox');
  stage.appendChild(frame);
  const init = sandboxInit(viz, nonce);
  const onMsg = (e) => {
    if (!frame.contentWindow || e.source !== frame.contentWindow) return;
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.mq === 'ready') { frame.contentWindow.postMessage(init, '*'); return; } // opaque origin: '*' is the only target
    if (d.mq !== nonce) return;
    if (d.type === 'height' && typeof d.height === 'number' && Number.isFinite(d.height)) {
      frame.style.height = Math.max(SANDBOX_HEIGHT.clampMin, Math.min(SANDBOX_HEIGHT.clampMax, Math.round(d.height))) + 'px';
    }
  };
  window.addEventListener('message', onMsg); // before the frame exists, so its 'ready' cannot be missed
  cleanups.push(() => window.removeEventListener('message', onMsg));
  frame.src = new URL(SANDBOX_PAGE, import.meta.url).href;
  root.appendChild(stage);
}

/**
 * Pure (no DOM): render frame k of a scene-kind spec (graph/plane/space/matrix/cd/formula) exactly as the mounted
 * figure would first show it. Returns the kind renderer's output: { W, H, svg, labels, … } or { html }.
 * opts: { params, toggles: bool[] (per control index), reseeds } — for tests and tools.
 */
export function renderFrame(viz, k = 0, opts = {}) {
  const K = viz && KIND_RENDERERS[viz.kind];
  if (!K) throw new Error('renderFrame: not a scene kind: ' + (viz && viz.kind));
  const controls = Array.isArray(viz.controls) ? viz.controls.filter(c => c && typeof c === 'object') : [];
  const frames = Array.isArray(viz.frames) && viz.frames.length ? viz.frames : [null];
  const frame = frames[k] || null;
  const params = Object.assign(initParams(viz, controls), frame && frame.params ? frame.params : {}, opts.params || {});
  const camera = viz.kind === 'space' ? Object.assign({}, space.DEFAULT_CAMERA, viz.camera || {}, (frame && frame.camera) || {}) : null;
  const tg = opts.toggles || controls.map(c => c.type === 'toggle' && !!c.value);
  const overlays = controls.map((c, i) => (c.type === 'toggle' && c.state && tg[i] ? c.state : null)).filter(Boolean);
  const seed = (seedOf(viz.seed == null ? 1 : viz.seed) + (opts.reseeds || 0)) >>> 0;
  return K.render(viz, { st: resolveState(viz, frame, overlays), params, seed, cache: {}, uid: 'r' + (++UID), frame, camera, measured: new Map() });
}

/* ---------- scene kinds (graph, plane, space, matrix, cd, formula) ---------- */
function initParams(spec, controls) {
  const p = {};
  if (spec.params && typeof spec.params === 'object') {
    for (const [k, v] of Object.entries(spec.params)) p[k] = typeof v === 'boolean' ? (v ? 1 : 0) : Number(v);
  }
  for (const c of controls) {
    if (!c.param || Object.prototype.hasOwnProperty.call(p, c.param)) continue;
    if (c.type === 'slider') p[c.param] = typeof c.value === 'number' ? c.value : (typeof c.min === 'number' ? c.min : 0);
    else if (c.type === 'toggle') p[c.param] = c.value ? 1 : 0;
  }
  return p;
}

function mountScene(root, spec, K, cleanups, api, opts) {
  const frames = Array.isArray(spec.frames) && spec.frames.length ? spec.frames : [null];
  let compareIdx = null;
  if (spec.compare === true) compareIdx = frames.map((_, i) => i).slice(0, 4);
  else if (Array.isArray(spec.compare)) compareIdx = spec.compare.filter(i => Number.isInteger(i) && i >= 0 && i < frames.length).slice(0, 4);
  if (compareIdx && compareIdx.length < 2) compareIdx = null;
  const controls = Array.isArray(spec.controls) ? spec.controls.filter(c => c && typeof c === 'object') : [];

  const S = {
    frame: 0,
    params: initParams(spec, controls),
    seed0: seedOf(spec.seed == null ? 1 : spec.seed),
    reseeds: 0,
    toggles: controls.map(c => (c.type === 'toggle' ? !!c.value : false)),
    camera: spec.kind === 'space' ? Object.assign({}, space.DEFAULT_CAMERA, spec.camera || {}) : null,
  };
  const f0 = frames[0];
  if (f0 && f0.params && !compareIdx) Object.assign(S.params, f0.params);
  if (f0 && f0.camera && S.camera) Object.assign(S.camera, f0.camera);
  const seed = () => (S.seed0 + S.reseeds) >>> 0;
  const labelCache = new Map();
  const labelHtml = (text, mode) => {
    const k = (mode === 'tex' ? 't\u0001' : 'm\u0001') + text;
    let v = labelCache.get(k);
    if (v === undefined) {
      v = mode === 'tex' && !String(text).includes('$') ? mathHtml(String(text), false) : mdInline(String(text));
      if (labelCache.size > 800) labelCache.clear();
      labelCache.set(k, v);
    }
    return v;
  };

  const panelsEl = h('div', 'vz-panels' + (compareIdx ? ' vz-compare vz-n' + compareIdx.length : ''));
  root.appendChild(panelsEl);
  const panels = (compareIdx || [null]).map((fi) => {
    const el = h('div', 'vz-panel');
    const stage = h('div', 'vz-stage');
    const host = h('div', 'vz-host');
    const labelsEl = h('div', 'vz-labels', { 'aria-hidden': 'false' });
    stage.append(host, labelsEl);
    el.appendChild(stage);
    let cap = null;
    if (fi != null) { cap = h('div', 'vz-caption vz-panel-caption'); el.appendChild(cap); }
    panelsEl.appendChild(el);
    return { fi, el, stage, host, labelsEl, cap, cache: {}, uid: 'v' + (++UID), labelNodes: new Map(), measured: new Map(), measurePass: 0, out: null, W: 0, H: 0 };
  });

  // stepping UI
  let prevBtn = null, nextBtn = null, countEl = null, capEl = null;
  if (!compareIdx) {
    if (frames.length > 1) {
      const bar = h('div', 'vz-steps');
      prevBtn = button('vz-step', '◀', '이전 단계');
      nextBtn = button('vz-step', '▶', '다음 단계');
      countEl = h('span', 'vz-step-count', { 'aria-live': 'polite' });
      bar.append(prevBtn, countEl, nextBtn);
      root.appendChild(bar);
      prevBtn.addEventListener('click', () => goTo(S.frame - 1));
      nextBtn.addEventListener('click', () => goTo(S.frame + 1));
    }
    if (frames.some(f => f && typeof f.caption === 'string' && f.caption.trim())) {
      capEl = h('div', 'vz-caption', { 'aria-live': 'polite' });
      root.appendChild(capEl);
    }
  }

  // 3D: views, hint
  if (S.camera) {
    const bar = h('div', 'vz-views');
    const views = Array.isArray(spec.views) ? spec.views : [];
    for (const v of views) {
      if (!v || typeof v !== 'object') continue;
      const b = button('vz-view', mdInline(String(v.label || '')));
      b.addEventListener('click', () => { S.camera.az = Number(v.az) || 0; S.camera.el = Number(v.el) || 0; requestRender(); });
      bar.appendChild(b);
    }
    const reset = button('vz-view', '↺', '처음 시점으로');
    const home = Object.assign({}, S.camera);
    reset.addEventListener('click', () => {
      const f = frames[compareIdx ? 0 : S.frame];
      Object.assign(S.camera, home, f && f.camera ? f.camera : {});
      requestRender();
    });
    bar.appendChild(reset);
    if (spec.rotate !== false) {
      const hint = h('span', 'vz-hint');
      hint.textContent = '끌어서 돌려 보기';
      bar.appendChild(hint);
    }
    root.appendChild(bar);
  }

  // controls
  const sliders = new Map();
  if (controls.length) {
    const ctl = h('div', 'vz-controls');
    controls.forEach((c, i) => {
      if (c.type === 'slider' && c.param) {
        const lab = h('label', 'vz-ctl');
        const span = h('span', 'vz-ctl-label');
        span.innerHTML = mdInline(String(c.label != null ? c.label : c.param));
        const inp = h('input', 'vz-range', { type: 'range' });
        inp.min = String(c.min); inp.max = String(c.max); inp.step = c.step != null ? String(c.step) : 'any';
        inp.value = String(S.params[c.param]);
        const out = h('output', 'vz-ctl-val');
        out.textContent = formatNumber(S.params[c.param], 3);
        inp.addEventListener('input', () => { S.params[c.param] = Number(inp.value); out.textContent = formatNumber(Number(inp.value), 3); requestRender(); });
        lab.append(span, inp, out);
        ctl.appendChild(lab);
        sliders.set(c.param, { inp, out, c });
      } else if (c.type === 'toggle') {
        const b = button('vz-toggle', mdInline(String(c.label || '')));
        b.setAttribute('aria-pressed', String(S.toggles[i]));
        b.addEventListener('click', () => {
          S.toggles[i] = !S.toggles[i];
          b.setAttribute('aria-pressed', String(S.toggles[i]));
          if (c.param) S.params[c.param] = S.toggles[i] ? 1 : 0;
          requestRender();
        });
        ctl.appendChild(b);
      } else if (c.type === 'reseed') {
        const b = button('vz-reseed', '↻ ' + mdInline(String(c.label || '새 예제')));
        b.addEventListener('click', () => {
          S.reseeds++;
          for (const p of panels) p.measured.clear();
          requestRender();
        });
        ctl.appendChild(b);
      }
    });
    root.appendChild(ctl);
  }
  const syncSliders = () => {
    for (const [param, s] of sliders) {
      s.inp.value = String(S.params[param]);
      s.out.textContent = formatNumber(S.params[param], 3);
    }
  };

  function overlays() {
    return controls.map((c, i) => (c.type === 'toggle' && c.state && S.toggles[i] ? c.state : null)).filter(Boolean);
  }
  function panelParams(p) {
    const f = p.fi != null ? frames[p.fi] : null;
    return f && f.params ? Object.assign({}, S.params, f.params) : S.params;
  }

  function draw(p, out) {
    p.out = out;
    if (out.html != null) {
      p.stage.classList.add('vz-html');
      p.host.innerHTML = out.html; // built from escaped text + KaTeX output by the kind renderer
      p.labelsEl.textContent = '';
      p.labelNodes.clear();
      return;
    }
    p.W = out.W; p.H = out.H;
    // tall figures stop growing on wide screens; small diagrams (cd) are not blown up beyond 1.6×
    p.stage.style.maxWidth = Math.round(Math.min(out.W / out.H * MAX_FIG_HEIGHT, out.W * 1.6)) + 'px';
    p.host.innerHTML = `<svg class="vz-svg" viewBox="0 0 ${out.W} ${out.H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${out.svg}</svg>`;
    const seen = new Set();
    for (const L of out.labels || []) {
      if (seen.has(L.key)) continue;
      seen.add(L.key);
      let node = p.labelNodes.get(L.key);
      if (!node) { node = h('div'); p.labelsEl.appendChild(node); p.labelNodes.set(L.key, node); node._html = null; }
      const html = labelHtml(L.text, L.mode);
      if (node._html !== html) { node.innerHTML = html; node._html = html; }
      node.className = 'vz-label' + (L.cls ? ' ' + L.cls : '') + (L.dim ? ' vz-dim' : '');
      node.style.left = (L.x / out.W * 100).toFixed(3) + '%';
      node.style.top = (L.y / out.H * 100).toFixed(3) + '%';
      const t = COMPASS[L.pos] || COMPASS.c;
      node.style.transform = `translate(${t[0]}%, ${t[1]}%)`;
      node.style.color = L.color || '';
    }
    for (const [k, node] of p.labelNodes) if (!seen.has(k)) { node.remove(); p.labelNodes.delete(k); }
  }

  function renderPanel(p) {
    const fIdx = p.fi != null ? p.fi : S.frame;
    const frame = frames[fIdx] || null;
    const st = resolveState(spec, frame, overlays());
    const params = panelParams(p);
    const env = { st, params, seed: seed(), cache: p.cache, uid: p.uid, frame, camera: S.camera, measured: p.measured };
    let out;
    try { out = K.render(spec, env); }
    catch (e) {
      if (typeof console !== 'undefined') console.error('[viz]', e);
      p.host.textContent = '';
      p.labelsEl.textContent = '';
      p.labelNodes.clear();
      showError(p.host, '그림을 그릴 수 없습니다');
      return;
    }
    draw(p, out);
    if (p.cap) {
      const c = frame && frame.caption ? interpolate(frame.caption, makeScope(params, seed()), 2) : '';
      p.cap.innerHTML = c ? md(c) : '';
    }
    if (out.measure) scheduleMeasure(p);
  }

  function updateUI() {
    if (countEl) {
      countEl.textContent = `${S.frame + 1} / ${frames.length}`;
      prevBtn.disabled = S.frame === 0;
      nextBtn.disabled = S.frame === frames.length - 1;
    }
    if (capEl) {
      const f = frames[S.frame];
      const c = f && f.caption ? interpolate(f.caption, makeScope(S.params, seed()), 2) : '';
      capEl.innerHTML = c ? md(c) : '';
    }
  }

  function renderAll() { for (const p of panels) renderPanel(p); updateUI(); }
  let rafH = 0;
  function requestRender() {
    if (rafH) return;
    rafH = raf(() => { rafH = 0; renderAll(); });
  }
  cleanups.push(() => { if (rafH) caf(rafH); });

  let playback;
  function goTo(k) {
    jumpTo(k);
    playback?.manual();
  }
  function jumpTo(k) {
    if (compareIdx) return;
    k = Math.max(0, Math.min(frames.length - 1, k | 0));
    if (k === S.frame) return;
    S.frame = k;
    api.frame = k;
    const f = frames[k];
    if (f && f.params) { Object.assign(S.params, f.params); syncSliders(); }
    if (f && f.camera && S.camera) Object.assign(S.camera, f.camera);
    renderAll();
    if (opts && typeof opts.onFrame === 'function') opts.onFrame(k);
  }
  api.goTo = goTo;
  if (spec.autoplay && countEl && capEl && typeof IntersectionObserver !== 'undefined') {
    playback = mountPlayback({
      root, bar:countEl.parentElement, caption:capEl, frames, state:S, go:jumpTo,
      draw(values) {
        Object.assign(S.params, values);
        syncSliders();
        renderPanel(panels[0]);
      }
    });
    cleanups.push(() => playback.destroy());
  }

  // keyboard: ← → step through frames when focus is inside the figure (not on a slider)
  const onKey = (e) => {
    if (compareIdx || frames.length < 2) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft') { goTo(S.frame - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { goTo(S.frame + 1); e.preventDefault(); }
  };
  root.addEventListener('keydown', onKey);

  // measurement (cd): label boxes in viewBox units, re-render until stable
  function scheduleMeasure(p) {
    if (p.measureQueued) return;
    p.measureQueued = true;
    raf(() => { p.measureQueued = false; measure(p); });
  }
  function measure(p) {
    if (!p.W || !root.isConnected) return;
    const r = p.host.getBoundingClientRect();
    if (!r.width) return;
    const f = p.W / r.width;
    let changed = false;
    for (const [k, node] of p.labelNodes) {
      const b = node.getBoundingClientRect();
      const w = b.width * f, hh = b.height * f;
      const old = p.measured.get(k);
      if (!old || Math.abs(old.w - w) > 1.5 || Math.abs(old.h - hh) > 1.5) { p.measured.set(k, { w, h: hh }); changed = true; }
    }
    if (changed && p.measurePass < 3) { p.measurePass++; renderPanel(p); }
  }
  if (K === cd) {
    if (typeof ResizeObserver === 'function') {
      let lastW = 0;
      const ro = new ResizeObserver(() => {
        const w = root.getBoundingClientRect().width;
        if (Math.abs(w - lastW) < 2) return;
        lastW = w;
        for (const p of panels) { p.measurePass = 0; scheduleMeasure(p); }
      });
      ro.observe(root);
      cleanups.push(() => ro.disconnect());
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const p of panels) { p.measurePass = 0; scheduleMeasure(p); } });
  }

  // pointer interaction: 3D rotation, draggable points
  for (const p of panels) {
    let drag = null;
    const toView = (e) => {
      const r = p.host.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * p.W, (e.clientY - r.top) / r.height * p.H];
    };
    if (S.camera && spec.rotate !== false) p.stage.classList.add('vz-rotatable');
    const down = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const t = e.target && e.target.closest ? e.target.closest('[data-drag]') : null;
      if (t && p.out && p.out.drag) {
        const def = p.out.drag.find(d => d.id === t.getAttribute('data-drag'));
        if (def) {
          drag = { kind: 'point', def, id: e.pointerId };
          try { p.stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          e.preventDefault();
          return;
        }
      }
      if (S.camera && spec.rotate !== false) {
        drag = { kind: 'rotate', id: e.pointerId, x: e.clientX, y: e.clientY, az: S.camera.az, el: S.camera.el, touch: e.pointerType === 'touch' };
        try { p.stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
    };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.kind === 'rotate') {
        S.camera.az = drag.az - (e.clientX - drag.x) * 0.5;
        if (!drag.touch) S.camera.el = Math.max(-89, Math.min(89, drag.el + (e.clientY - drag.y) * 0.5));
        requestRender();
      } else if (drag.kind === 'point' && p.out && p.out.toWorld) {
        const [vx, vy] = toView(e);
        let [wx, wy] = p.out.toWorld(vx, vy);
        const v = p.out.view;
        if (v) { wx = Math.max(v[0], Math.min(v[1], wx)); wy = Math.max(v[2], Math.min(v[3], wy)); }
        const snap = (param, val) => {
          const s = sliders.get(param);
          if (s) {
            const c = s.c;
            val = Math.max(c.min, Math.min(c.max, val));
            if (typeof c.step === 'number' && c.step > 0) val = c.min + Math.round((val - c.min) / c.step) * c.step;
          }
          return Math.round(val * 1000) / 1000;
        };
        if (drag.def.xParam) S.params[drag.def.xParam] = snap(drag.def.xParam, wx);
        if (drag.def.yParam) S.params[drag.def.yParam] = snap(drag.def.yParam, wy);
        syncSliders();
        requestRender();
      }
    };
    const up = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
    p.stage.addEventListener('pointerdown', down);
    p.stage.addEventListener('pointermove', move);
    p.stage.addEventListener('pointerup', up);
    p.stage.addEventListener('pointercancel', up);
  }

  renderAll();
}
