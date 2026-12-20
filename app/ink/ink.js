// Pen handwriting over the current page — V1's inkPad ported as-is in behavior, keyed by stable page ids.
//
// Input rules (Samsung-Notes style, tuned on real tablets in V1):
//   - pen always draws; mouse always draws (stands in for a pen on PCs)
//   - finger draws until a pen has ever been seen on this device, then it scrolls (palm rejection)
//   - "book mode" (default): the canvas takes no pointer events at all, so scrolling, text selection
//     (for the tutor) and links work natively
//   - taps on interactive controls pass through even in drawing mode; two fingers = native pinch-zoom
// Points are normalized by the card WIDTH on both axes, so revealing an answer (height change) never moves ink.
import * as local from '../store/local.js';

const PEN_SEEN = 'pen_seen';
const ERASE_RADIUS = 16;
// taps here pass through to the control even in drawing mode (figures stay drawable: annotate them;
// rotate/drag figures in book mode)
const INTERACTIVE = 'button, a, select, input, textarea, label, summary, .ref, .film-stage';

let getCtx = () => null;     // -> { sid, uid, pid, partPageIds: [] }
let bookMode = true, erasing = false;
let color = '#1B2333', penWidth = 4;
let canvas = null, cx = null, ro = null;
let drawing = false, curStroke = null, curErasing = false, drawPointerId = null;
let scrollPointerId = null, lastScrollY = 0, scrollStartX = 0, scrollStartY = 0, scrollMoved = false;
let penEverSeen = !!local.read(PEN_SEEN, false), penActive = false;
let activeTouchIds = [], multiTouch = false;
const dpr = () => window.devicePixelRatio || 1;

function strokes() { const c = getCtx(); return c ? local.getPageStrokes(c.sid, c.uid, c.pid) : []; }
function setStrokes(arr) { const c = getCtx(); if (c) local.setPageStrokes(c.sid, c.uid, c.pid, arr); }

function shouldDraw(type) {
  if (bookMode) return false;
  if (type === 'touch') return !penEverSeen;
  return true;
}
function isOverInteractive(x, y) {
  canvas.style.pointerEvents = 'none';
  const el = document.elementFromPoint(x, y);
  canvas.style.pointerEvents = 'auto';
  return !!(el && el.closest(INTERACTIVE));
}
function markPenSeen() { if (!penEverSeen) { penEverSeen = true; local.write(PEN_SEEN, true); } }

function resize() {
  const card = canvas && canvas.parentElement;
  if (!card) return;
  canvas.style.width = '0px'; canvas.style.height = '0px';   // don't let the old size inflate scrollHeight
  const w = Math.max(1, card.clientWidth), h = Math.max(1, card.scrollHeight);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  canvas.width = Math.max(1, Math.round(w * dpr())); canvas.height = Math.max(1, Math.round(h * dpr()));
  cx = canvas.getContext('2d');
  cx.scale(dpr(), dpr());
}
function redraw() {
  if (!cx || !canvas) return;
  const w = canvas.clientWidth;
  cx.clearRect(0, 0, w, canvas.clientHeight);
  for (const s of strokes()) drawStroke(s, w);
}
function drawStroke(s, w) {
  cx.strokeStyle = s.color; cx.fillStyle = s.color; cx.lineCap = 'round'; cx.lineJoin = 'round';
  cx.lineWidth = Math.max(1, s.widthNorm * w);
  if (s.pts.length < 2) {
    const p = s.pts[0];
    cx.beginPath(); cx.arc(p[0] * w, p[1] * w, Math.max(0.5, s.widthNorm * w / 2), 0, Math.PI * 2); cx.fill();
    return;
  }
  cx.beginPath();
  s.pts.forEach((p, i) => (i ? cx.lineTo(p[0] * w, p[1] * w) : cx.moveTo(p[0] * w, p[1] * w)));
  cx.stroke();
}
function distSq(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
  let t = L === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / L;
  t = Math.max(0, Math.min(1, t));
  const ex = px - (x1 + t * dx), ey = py - (y1 + t * dy);
  return ex * ex + ey * ey;
}
function eraseAt(clientX, clientY) {
  const r = canvas.getBoundingClientRect(), w = r.width, ex = clientX - r.left, ey = clientY - r.top, r2 = ERASE_RADIUS ** 2;
  let changed = false;
  const kept = strokes().filter(s => {
    let hit = false;
    if (s.pts.length < 2) { const p = s.pts[0]; hit = (p[0] * w - ex) ** 2 + (p[1] * w - ey) ** 2 <= r2; }
    else for (let i = 1; i < s.pts.length && !hit; i++) hit = distSq(ex, ey, s.pts[i - 1][0] * w, s.pts[i - 1][1] * w, s.pts[i][0] * w, s.pts[i][1] * w) <= r2;
    if (hit) changed = true;
    return !hit;
  });
  if (changed) { setStrokes(kept); redraw(); }
}
function beginStroke(x, y, pressureRaw) {
  const r = canvas.getBoundingClientRect(), w = r.width, pressure = pressureRaw > 0 ? pressureRaw : 0.5;
  curStroke = { color, widthNorm: (penWidth * (0.5 + 0.5 * pressure)) / w, pts: [[(x - r.left) / w, (y - r.top) / w]] };
  cx.strokeStyle = color; cx.lineWidth = Math.max(1, curStroke.widthNorm * w); cx.lineCap = 'round'; cx.lineJoin = 'round';
}
function appendPoint(x, y) {
  if (!curStroke) return;
  const r = canvas.getBoundingClientRect(), w = r.width, nx = (x - r.left) / w, ny = (y - r.top) / w;
  const last = curStroke.pts[curStroke.pts.length - 1];
  curStroke.pts.push([nx, ny]);
  cx.beginPath(); cx.moveTo(last[0] * w, last[1] * w); cx.lineTo(nx * w, ny * w); cx.stroke();
}
function commit() {
  if (!curStroke) return;
  if (curStroke.pts.length === 1) drawStroke(curStroke, canvas.getBoundingClientRect().width);
  setStrokes(strokes().concat([curStroke]));
  curStroke = null;
}

function onDown(ev) {
  if (ev.pointerType === 'mouse' && ev.button !== 0) return;
  if (ev.pointerType === 'pen') {
    markPenSeen(); penActive = true;
    if (scrollPointerId !== null) { try { canvas.releasePointerCapture(scrollPointerId); } catch {} scrollPointerId = null; }
  }
  if (ev.pointerType === 'touch' && penActive) return;            // palm while the pen is down
  if (ev.pointerType === 'touch') {
    activeTouchIds.push(ev.pointerId);
    if (activeTouchIds.length >= 2) { drawing = false; curStroke = null; redraw(); multiTouch = true; return; }
  }
  if (multiTouch) return;
  if (!shouldDraw(ev.pointerType) || isOverInteractive(ev.clientX, ev.clientY)) {
    scrollPointerId = ev.pointerId; lastScrollY = ev.clientY; scrollStartX = ev.clientX; scrollStartY = ev.clientY; scrollMoved = false;
    try { canvas.setPointerCapture(ev.pointerId); } catch {}
    return;
  }
  ev.preventDefault();
  try { canvas.setPointerCapture(ev.pointerId); } catch {}
  drawing = true; drawPointerId = ev.pointerId; curErasing = erasing;
  if (curErasing) eraseAt(ev.clientX, ev.clientY); else beginStroke(ev.clientX, ev.clientY, ev.pressure);
}
function onMove(ev) {
  if (multiTouch) return;
  if (scrollPointerId === ev.pointerId) {
    if (Math.abs(ev.clientX - scrollStartX) > 6 || Math.abs(ev.clientY - scrollStartY) > 6) scrollMoved = true;
    window.scrollBy(0, -(ev.clientY - lastScrollY));
    lastScrollY = ev.clientY;
    return;
  }
  if (!drawing || ev.pointerId !== drawPointerId) return;
  const co = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
  for (const e of (co.length ? co : [ev])) (curErasing ? eraseAt(e.clientX, e.clientY) : appendPoint(e.clientX, e.clientY));
}
function onUp(ev) {
  if (ev.pointerType === 'pen') penActive = false;
  if (ev.pointerType === 'touch') {
    const k = activeTouchIds.indexOf(ev.pointerId);
    if (k !== -1) activeTouchIds.splice(k, 1);
    if (multiTouch) { if (!activeTouchIds.length) multiTouch = false; return; }
  }
  if (scrollPointerId === ev.pointerId) {
    try { canvas.releasePointerCapture(ev.pointerId); } catch {}
    scrollPointerId = null;
    if (!scrollMoved) {   // a tap, not a drag: forward the click to whatever is under the canvas
      canvas.style.pointerEvents = 'none';
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      canvas.style.pointerEvents = 'auto';
      if (el) el.click();
    }
    return;
  }
  if (!drawing || ev.pointerId !== drawPointerId) return;
  drawing = false; drawPointerId = null;
  try { canvas.releasePointerCapture(ev.pointerId); } catch {}
  if (curErasing) { curStroke = null; return; }
  commit();
}

function setBookMode(v) {
  bookMode = v;
  const btn = document.getElementById('penToggleBtn');
  if (btn) { btn.classList.toggle('is-on', v); btn.setAttribute('aria-pressed', String(v)); btn.title = v ? '필기 모드 켜기' : '필기 모드 끄기(책보기)'; }
  if (canvas) canvas.style.pointerEvents = v ? 'none' : 'auto';
  document.body.classList.toggle('ink-drawing', !v);
}
function updateToolbar() {
  document.querySelectorAll('.ink-swatch').forEach(b => b.classList.toggle('is-active', !erasing && b.dataset.color === color));
  document.querySelectorAll('.ink-width').forEach(b => b.classList.toggle('is-active', +b.dataset.width === penWidth));
  const eb = document.getElementById('inkEraseBtn');
  if (eb) { eb.classList.toggle('is-active', erasing); eb.setAttribute('aria-pressed', String(erasing)); }
}

export function init(ctxFn) {
  getCtx = ctxFn;
  document.getElementById('penToggleBtn').addEventListener('click', () => setBookMode(!bookMode));
  setBookMode(true);
  document.querySelectorAll('.ink-swatch').forEach(b => b.addEventListener('click', () => { color = b.dataset.color; erasing = false; updateToolbar(); }));
  document.querySelectorAll('.ink-width').forEach(b => b.addEventListener('click', () => { penWidth = +b.dataset.width; updateToolbar(); }));
  document.getElementById('inkEraseBtn').addEventListener('click', () => { erasing = !erasing; updateToolbar(); });
  document.getElementById('inkUndoBtn').addEventListener('click', () => { const a = strokes(); if (a.length) { setStrokes(a.slice(0, -1)); redraw(); } });
  const trash = document.getElementById('inkTrashBtn'), menu = document.getElementById('inkTrashMenu');
  trash.addEventListener('click', (e) => {
    e.stopPropagation();
    const r = trash.getBoundingClientRect();
    menu.style.left = Math.min(r.left, window.innerWidth - 200) + 'px'; menu.style.top = (r.bottom + 6) + 'px';
    menu.hidden = !menu.hidden;
  });
  menu.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    menu.hidden = true;
    const c = getCtx(); if (!c) return;
    if (b.dataset.scope === 'part') {
      if (!confirm('이 묶음(절)의 모든 페이지 필기를 지울까요?')) return;
      for (const pid of c.partPageIds) local.setPageStrokes(c.sid, c.uid, pid, []);
    } else {
      if (!confirm('이 페이지의 필기를 전부 지울까요?')) return;
      setStrokes([]);
    }
    redraw();
  }));
  document.addEventListener('click', (e) => { if (!menu.hidden && e.target !== trash && !menu.contains(e.target)) menu.hidden = true; });
  updateToolbar();
  const sticky = () => { const el = document.getElementById('stickyTop'); if (el) document.documentElement.style.setProperty('--sticky-h', el.offsetHeight + 'px'); };
  sticky();
  window.addEventListener('resize', () => { sticky(); resize(); redraw(); });
}

export function attach(card) {
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'ink-canvas';
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  canvas.style.pointerEvents = bookMode ? 'none' : 'auto';
  if (!card) { canvas.remove(); return; }
  card.style.position = 'relative';
  card.appendChild(canvas);
  requestAnimationFrame(() => {
    resize(); redraw();
    if (ro) ro.disconnect();
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { resize(); redraw(); }); ro.observe(card); }
  });
}

export const refresh = () => redraw();
export const isBookMode = () => bookMode;
