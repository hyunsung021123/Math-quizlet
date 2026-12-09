// app/viz/core.js — pieces shared by every kind renderer and by the validator.
// Pure module: no DOM access (importable in Node).
//
//   COLORS / colorOf(name)       named palette (authors use names or #hex, never raw CSS)
//   resolveState(spec, frame, overlays, expand) -> State   frame semantics (see docs/v2/viz.md §프레임)
//   svg helpers: esc, n (number formatting), attrs(...)
//   label helpers: compass anchors for HTML label overlays

export const COLORS = Object.freeze({
  primary: '#2E4374',
  accent: '#B77F27',
  blue: '#3E63A8',
  green: '#2F7D5B',
  red: '#B0483C',
  purple: '#7A4A9B',
  teal: '#2C7C86',
  ink: '#1B2333',
  gray: '#8A90A3',
  light: '#C7CCD6',
});
export const COLOR_NAMES = Object.freeze(Object.keys(COLORS));
const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isColor(c) { return typeof c === 'string' && (Object.prototype.hasOwnProperty.call(COLORS, c) || HEX_RE.test(c)); }
export function colorOf(c, fallback = COLORS.primary) {
  if (typeof c !== 'string') return fallback;
  if (Object.prototype.hasOwnProperty.call(COLORS, c)) return COLORS[c];
  if (HEX_RE.test(c)) return c;
  return fallback;
}
// rgba() string from a palette/hex color
export function tint(c, alpha) {
  let h = colorOf(c).slice(1);
  if (h.length === 3) h = h.split('').map(x => x + x).join('');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.round(Math.max(0, Math.min(1, alpha)) * 1000) / 1000})`;
}
// mix a color toward white (t=0 → color, t=1 → white)
export function lighten(c, t) {
  let h = colorOf(c).slice(1);
  if (h.length === 3) h = h.split('').map(x => x + x).join('');
  const f = (i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - t) + 255 * t);
  const hx = (v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return '#' + hx(f(0)) + hx(f(2)) + hx(f(4));
}
export function darken(c, t) {
  let h = colorOf(c).slice(1);
  if (h.length === 3) h = h.split('').map(x => x + x).join('');
  const f = (i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - t));
  const hx = (v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return '#' + hx(f(0)) + hx(f(2)) + hx(f(4));
}

export const STYLE_KEYS = ['color', 'fill', 'width', 'dash', 'opacity', 'size'];

/* ---------- SVG string helpers ---------- */
export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function n(v) {
  if (!Number.isFinite(v)) return 0;
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
}
export function pts(arr) { return arr.map(p => n(p[0]) + ',' + n(p[1])).join(' '); }
export function dashOf(d, width = 2) {
  if (!d) return '';
  if (d === true) return `${n(width * 2.6)},${n(width * 2)}`;
  if (typeof d === 'string' && /^[0-9.]+(?:[ ,][0-9.]+)*$/.test(d)) return d;
  if (d === 'dot' || d === 'dotted') return `0.5,${n(width * 2.4)}`;
  return `${n(width * 2.6)},${n(width * 2)}`;
}
// attribute string from an object (values escaped; null/undefined/false skipped)
export function attrs(o) {
  let s = '';
  for (const [k, v] of Object.entries(o)) {
    if (v == null || v === false || v === '') continue;
    s += ` ${k}="${esc(typeof v === 'number' ? n(v) : v)}"`;
  }
  return s;
}

/* ---------- frame state ----------
 * A frame is a *complete, independent* state applied to the base scene (frames are not cumulative):
 *   base: element `hidden:true` hides it; element `label` / style fields are the base look.
 *   frame: show / hide / highlight / dim / focus / labels / style / params (+ kind-specific keys).
 * Toggle controls with a `state` overlay are merged on top of the current frame (lists union, maps override).
 * `expand(ids)` turns set names (spec.sets) into member ids; kinds may add implied ids (e.g. edge endpoints).
 */
export function emptyState() {
  return { hidden: new Set(), shown: new Set(), hl: new Map(), dim: new Set(), focus: null, labels: new Map(), style: new Map() };
}

export function makeExpander(sets) {
  const S = sets && typeof sets === 'object' ? sets : {};
  return function expand(list, out = new Set(), seen = new Set()) {
    if (!Array.isArray(list)) return out;
    for (const raw of list) {
      const id = String(raw);
      if (Object.prototype.hasOwnProperty.call(S, id) && Array.isArray(S[id])) {
        if (seen.has(id)) continue;
        seen.add(id);
        expand(S[id], out, seen);
      } else out.add(id);
    }
    return out;
  };
}

function applyLayer(st, layer, expand) {
  if (!layer || typeof layer !== 'object') return;
  for (const id of expand(layer.show)) { st.shown.add(id); st.hidden.delete(id); }
  for (const id of expand(layer.hide)) { st.hidden.add(id); st.shown.delete(id); }
  const hl = layer.highlight;
  if (Array.isArray(hl)) for (const id of expand(hl)) st.hl.set(id, 'accent');
  else if (hl && typeof hl === 'object') {
    for (const [color, ids] of Object.entries(hl)) for (const id of expand(ids)) st.hl.set(id, color);
  }
  for (const id of expand(layer.dim)) st.dim.add(id);
  if (Array.isArray(layer.focus)) {
    if (!st.focus) st.focus = new Set();
    for (const id of expand(layer.focus)) st.focus.add(id);
  }
  if (layer.labels && typeof layer.labels === 'object') {
    for (const [id, t] of Object.entries(layer.labels)) {
      for (const x of expand([id])) st.labels.set(x, t == null ? '' : String(t));
    }
  }
  if (layer.style && typeof layer.style === 'object') {
    for (const [id, s] of Object.entries(layer.style)) {
      if (!s || typeof s !== 'object') continue;
      for (const x of expand([id])) st.style.set(x, Object.assign({}, st.style.get(x) || {}, s));
    }
  }
}

// baseHidden: Set of ids hidden in the base scene
export function resolveState(spec, frame, overlays, baseHidden) {
  const expand = makeExpander(spec && spec.sets);
  const st = emptyState();
  if (baseHidden) for (const id of baseHidden) st.hidden.add(id);
  applyLayer(st, frame, expand);
  for (const o of overlays || []) applyLayer(st, o, expand);
  st.expand = expand;
  return st;
}

// Look up an element's resolved look. parentIds: ids whose state is inherited (e.g. polyhedron id for its faces).
export function look(st, id, parentIds) {
  const ids = [];
  if (parentIds) for (const p of parentIds) if (p != null) ids.push(String(p));
  if (id != null) ids.push(String(id));
  let hidden = false, hl = null, dim = false, label, style = null, inFocus = false;
  for (const x of ids) {
    if (st.hidden.has(x)) hidden = true;
    if (st.shown.has(x)) hidden = false;
    if (st.hl.has(x)) hl = st.hl.get(x);
    if (st.dim.has(x)) dim = true;
    if (st.labels.has(x)) label = st.labels.get(x);
    if (st.style.has(x)) style = Object.assign(style || {}, st.style.get(x));
    if (st.focus && st.focus.has(x)) inFocus = true;
  }
  if (st.focus && !inFocus) dim = true;
  if (hl) dim = false; // highlight wins over dim/focus
  return { hidden, hl, dim, label, style };
}

// Merge base element style fields with a frame style override and highlight.
// Returns { stroke, fill, width, dash, opacity, size, hl }
export function paint(el, lk, defaults = {}) {
  const s = Object.assign({}, defaults);
  for (const k of STYLE_KEYS) if (el && el[k] !== undefined) s[k] = el[k];
  if (lk && lk.style) for (const k of STYLE_KEYS) if (lk.style[k] !== undefined) s[k] = lk.style[k];
  const hl = lk && lk.hl;
  let stroke = colorOf(s.color, colorOf(defaults.color));
  let width = typeof s.width === 'number' ? s.width : (defaults.width || 2);
  if (hl) { stroke = colorOf(hl, COLORS.accent); width = width * 1.6 + 1; }
  let fill = s.fill;
  if (fill === true) fill = s.color || defaults.color || 'primary';
  let fillCss = 'none';
  if (fill && fill !== 'none') {
    const fo = typeof s.fillOpacity === 'number' ? s.fillOpacity : 0.16;
    fillCss = tint(hl ? hl : fill, hl ? 0.28 : fo);
  }
  let opacity = typeof s.opacity === 'number' ? s.opacity : 1;
  if (lk && lk.dim) opacity = Math.min(opacity, 0.18);
  return { stroke, fill: fillCss, width, dash: s.dash, opacity, size: s.size, hl, color: stroke };
}

/* ---------- labels (HTML overlays) ----------
 * Kinds return labels as { key, x, y, text, pos, cls, color } in viewBox units; the mount layer renders
 * text through md()/mdInline() (escaped + KaTeX) and positions the box so that its `pos` corner sits at (x,y).
 */
export const COMPASS = {
  c: [-50, -50], n: [-50, -100], s: [-50, 0], e: [0, -50], w: [-100, -50],
  ne: [0, -100], nw: [-100, -100], se: [0, 0], sw: [-100, 0],
};
const COMPASS_DIR = {
  c: [0, 0], n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0],
  ne: [0.72, -0.72], nw: [-0.72, -0.72], se: [0.72, 0.72], sw: [-0.72, 0.72],
};
// position a label at offset d (px) from (x,y) in compass direction pos
export function compassLabel(x, y, pos, d = 9) {
  const p = COMPASS_DIR[pos] ? pos : 'ne';
  const dir = COMPASS_DIR[p];
  return { x: x + dir[0] * d, y: y + dir[1] * d, pos: p };
}
// choose the compass point closest to a screen-direction vector (dx,dy)
export function compassFrom(dx, dy) {
  const L = Math.hypot(dx, dy);
  if (L < 1e-9) return 'ne';
  const a = Math.atan2(-dy, dx) * 180 / Math.PI; // math angle, screen y down
  const names = ['e', 'ne', 'n', 'nw', 'w', 'sw', 's', 'se'];
  const i = ((Math.round(a / 45) % 8) + 8) % 8;
  return names[i];
}
export function hasText(t) { return typeof t === 'string' && t.trim() !== ''; }
