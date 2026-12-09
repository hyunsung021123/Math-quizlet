// app/viz/kinds/cd.js — commutative diagrams and exact sequences (tikz-cd style).
// Nodes sit on a grid ([col, row], row grows downward); labels are TeX by default. Arrows are clipped to
// the label boxes: estimated from the TeX source, then refined from the DOM (env.measured) by the mount layer.
// Pure: render(spec, env) -> { W, H, svg, labels, measure: true }.
import { cdArrowIds } from '../../../shared/viz-spec.js';
import { look, esc, n, colorOf, tint, hasText } from '../core.js';

const FONT_CMDS = /\\(?:mathbb|mathcal|mathrm|mathbf|mathfrak|mathsf|mathit|operatorname|text|textrm|boldsymbol|left|right|big|Big|bigl|bigr|displaystyle)\b/g;
// rough size of a TeX label in px at the label font size (refined by measurement in the browser)
export function estimateTex(tex, size = 16) {
  let s = String(tex == null ? '' : tex).replace(/\$/g, '');
  s = s.replace(FONT_CMDS, '');
  let sub = 0;
  s = s.replace(/[_^]\{([^{}]*)\}/g, (m, g) => { sub += g.length; return ''; }).replace(/[_^](\\[a-zA-Z]+|.)/g, () => { sub += 1; return ''; });
  s = s.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}\s]/g, '');
  const w = (s.length + sub * 0.7) * size * 0.58 + 6;
  const tall = /\\frac|\\dfrac|\\sum|\\prod|\\int|\\binom/.test(String(tex));
  return { w: Math.max(w, size * 0.7), h: size * (tall ? 2.1 : 1.35) };
}

function clipToBox(c, dir, box, pad) {
  // distance from c along unit dir until leaving the (w,h) box centred at c (plus padding)
  const hw = box.w / 2 + pad, hh = box.h / 2 + pad;
  const tx = Math.abs(dir[0]) > 1e-9 ? hw / Math.abs(dir[0]) : Infinity;
  const ty = Math.abs(dir[1]) > 1e-9 ? hh / Math.abs(dir[1]) : Infinity;
  return Math.min(tx, ty);
}
const unit = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };

export function render(spec, env) {
  const { st } = env;
  const measured = env.measured || new Map();
  const nodes = Array.isArray(spec.nodes) ? spec.nodes.filter(nd => nd && Array.isArray(nd.at)) : [];
  const [sx, sy] = Array.isArray(spec.spacing) ? spec.spacing : [120, 86];
  const cols = nodes.map(nd => nd.at[0]), rows = nodes.map(nd => nd.at[1]);
  const minC = cols.length ? Math.min(...cols) : 0, minR = rows.length ? Math.min(...rows) : 0;
  const maxC = cols.length ? Math.max(...cols) : 0, maxR = rows.length ? Math.max(...rows) : 0;
  const MX = 56, MY = 40;
  const W = Math.max(220, Math.round((maxC - minC) * sx + 2 * MX));
  const H = Math.max(110, Math.round((maxR - minR) * sy + 2 * MY));
  const pos = new Map();
  const box = new Map();
  const labels = [];
  const out = [];
  const front = [];
  for (const nd of nodes) {
    const id = String(nd.id);
    const p = [MX + (nd.at[0] - minC) * sx + (W - ((maxC - minC) * sx + 2 * MX)) / 2, MY + (nd.at[1] - minR) * sy];
    pos.set(id, p);
    const text = nd.label != null ? String(nd.label) : id;
    const lk = look(st, id);
    const shown = !(lk.hidden || (nd.hidden === true && !st.shown.has(id)));
    const t = lk.label !== undefined ? lk.label : text;
    box.set(id, measured.get('n:' + id) || estimateTex(t, 17));
    if (!shown) { box.get(id).hidden = true; continue; }
    const color = lk.hl || (lk.style && lk.style.color) || nd.color || null;
    if (lk.hl) {
      const b = box.get(id);
      front.push(`<rect x="${n(p[0] - b.w / 2 - 4)}" y="${n(p[1] - b.h / 2 - 2)}" width="${n(b.w + 8)}" height="${n(b.h + 4)}" rx="7" fill="${esc(tint(lk.hl, 0.16))}" stroke="${esc(colorOf(lk.hl))}" stroke-width="1.3"/>`);
    }
    if (hasText(t)) labels.push({ key: 'n:' + id, x: p[0], y: p[1], text: t, pos: 'c', mode: 'tex', cls: 'vz-cd-node', color: color ? colorOf(color) : null, dim: lk.dim });
  }
  const aids = cdArrowIds(spec);
  (Array.isArray(spec.arrows) ? spec.arrows : []).forEach((a, i) => {
    if (!a || a.from == null || a.to == null) return;
    const id = aids[i];
    const A = pos.get(String(a.from)), B = pos.get(String(a.to));
    if (!A || !B || A === B) return;
    const lk = look(st, id);
    if (lk.hidden || (a.hidden === true && !st.shown.has(id))) return;
    const ba = box.get(String(a.from)), bb = box.get(String(a.to));
    if (ba.hidden || bb.hidden) return;
    const color = colorOf(lk.hl || (lk.style && lk.style.color) || a.color || 'ink');
    const width = ((lk.style && lk.style.width) || a.width || 1.4) * (lk.hl ? 1.6 : 1);
    let opacity = typeof a.opacity === 'number' ? a.opacity : 1;
    if (lk.style && typeof lk.style.opacity === 'number') opacity = lk.style.opacity;
    if (lk.dim) opacity = Math.min(opacity, 0.18);
    const d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L, d[1] / L];
    const nrm = [u[1], -u[0]]; // left of travel direction on screen
    const shift = (typeof a.shift === 'number' ? a.shift : 0) * 6;
    const A2 = [A[0] + nrm[0] * shift, A[1] + nrm[1] * shift], B2 = [B[0] + nrm[0] * shift, B[1] + nrm[1] * shift];
    const bend = (typeof a.bend === 'number' ? a.bend : 0) * Math.PI / 180;
    const ctrl = [(A2[0] + B2[0]) / 2 + nrm[0] * Math.tan(bend) * L / 2, (A2[1] + B2[1]) / 2 + nrm[1] * Math.tan(bend) * L / 2];
    const ds = bend ? unit([ctrl[0] - A2[0], ctrl[1] - A2[1]]) : u;
    const de = bend ? unit([B2[0] - ctrl[0], B2[1] - ctrl[1]]) : u;
    const ts = clipToBox(A2, ds, ba, 5), te = clipToBox(B2, [-de[0], -de[1]], bb, 5);
    const S = [A2[0] + ds[0] * ts, A2[1] + ds[1] * ts], E = [B2[0] - de[0] * te, B2[1] - de[1] * te];
    const head = a.head || 'arrow', tail = a.tail || 'none', line = a.line || 'solid';
    const back = head === 'none' ? 0 : (line === 'double' ? 3 : 1);
    const Eb = [E[0] - de[0] * back, E[1] - de[1] * back];
    const path = (off) => {
      const o = [nrm[0] * off, nrm[1] * off];
      if (bend) {
        const C = [ctrl[0] + o[0], ctrl[1] + o[1]];
        return `M ${n(S[0] + o[0])} ${n(S[1] + o[1])} Q ${n(C[0])} ${n(C[1])} ${n(Eb[0] + o[0])} ${n(Eb[1] + o[1])}`;
      }
      return `M ${n(S[0] + o[0])} ${n(S[1] + o[1])} L ${n(Eb[0] + o[0])} ${n(Eb[1] + o[1])}`;
    };
    const dash = line === 'dashed' ? ` stroke-dasharray="5,3.5"` : line === 'dotted' ? ` stroke-dasharray="0.6,3.6"` : '';
    const sAttr = ` fill="none" stroke="${esc(color)}" stroke-width="${n(width)}" stroke-linecap="round"${dash}`;
    let g = '';
    if (line === 'double') g += `<path d="${path(2)}"${sAttr}/><path d="${path(-2)}"${sAttr}/>`;
    else if (line !== 'none') g += `<path d="${path(0)}"${sAttr}/>`;
    // head
    const vee = (tip, dir, len, spread, oneSide = false) => {
      const c = Math.cos(spread), s = Math.sin(spread);
      const b1 = [-(dir[0] * c - dir[1] * s), -(dir[0] * s + dir[1] * c)];
      const b2 = [-(dir[0] * c + dir[1] * s), -(-dir[0] * s + dir[1] * c)];
      let p = `M ${n(tip[0] + b1[0] * len)} ${n(tip[1] + b1[1] * len)} L ${n(tip[0])} ${n(tip[1])}`;
      if (!oneSide) p += ` L ${n(tip[0] + b2[0] * len)} ${n(tip[1] + b2[1] * len)}`;
      return `<path d="${p}" fill="none" stroke="${esc(color)}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    };
    if (head === 'arrow' || head === 'two' || head === 'harpoon') {
      const spread = line === 'double' ? 0.72 : 0.5, len = line === 'double' ? 8 : 7.5;
      g += vee(E, de, len, spread, head === 'harpoon');
      if (head === 'two') g += vee([E[0] - de[0] * 4.5, E[1] - de[1] * 4.5], de, len, spread);
    }
    if (tail === 'hook' || tail === 'hook-') {
      const sgn = tail === 'hook' ? 1 : -1;
      const r = 3.6;
      const p0 = S, p1 = [S[0] + nrm[0] * 2 * r * sgn, S[1] + nrm[1] * 2 * r * sgn];
      const cpt = [S[0] - ds[0] * 2 * r + nrm[0] * r * sgn, S[1] - ds[1] * 2 * r + nrm[1] * r * sgn];
      g += `<path d="M ${n(p0[0])} ${n(p0[1])} Q ${n(cpt[0])} ${n(cpt[1])} ${n(p1[0])} ${n(p1[1])}" fill="none" stroke="${esc(color)}" stroke-width="${n(width)}" stroke-linecap="round"/>`;
    } else if (tail === 'mapsto') {
      const h = 4.5;
      g += `<path d="M ${n(S[0] + nrm[0] * h)} ${n(S[1] + nrm[1] * h)} L ${n(S[0] - nrm[0] * h)} ${n(S[1] - nrm[1] * h)}" stroke="${esc(color)}" stroke-width="${n(width)}" stroke-linecap="round"/>`;
    } else if (tail === 'tail') {
      g += vee([S[0] + ds[0] * 5, S[1] + ds[1] * 5], ds, 6.5, 0.55);
    }
    const target = lk.hl ? front : out;
    target.push(`<g data-id="${esc(id)}"${opacity < 1 ? ` opacity="${n(opacity)}"` : ''}>${g}</g>`);
    const text = lk.label !== undefined ? lk.label : a.label;
    if (hasText(text)) {
      const t = typeof a.pos === 'number' ? a.pos : 0.5;
      const P = bend
        ? [(1 - t) * (1 - t) * S[0] + 2 * (1 - t) * t * ctrl[0] + t * t * E[0], (1 - t) * (1 - t) * S[1] + 2 * (1 - t) * t * ctrl[1] + t * t * E[1]]
        : [S[0] + (E[0] - S[0]) * t, S[1] + (E[1] - S[1]) * t];
      const tan = bend ? unit([2 * (1 - t) * (ctrl[0] - S[0]) + 2 * t * (E[0] - ctrl[0]), 2 * (1 - t) * (ctrl[1] - S[1]) + 2 * t * (E[1] - ctrl[1])]) : u;
      const side = a.swap ? -1 : 1;
      const nn = [tan[1] * side, -tan[0] * side];
      const lb = measured.get('a:' + id) || estimateTex(text, 14);
      const off = Math.abs(nn[0]) * lb.w / 2 + Math.abs(nn[1]) * lb.h / 2 + 3 + (line === 'double' ? 2 : 0);
      labels.push({ key: 'a:' + id, x: P[0] + nn[0] * off, y: P[1] + nn[1] * off, text, pos: 'c', mode: 'tex', cls: 'vz-cd-lab', color: lk.hl ? colorOf(lk.hl) : (a.color ? colorOf(a.color) : null), dim: lk.dim });
    }
  });
  return { W, H, svg: out.concat(front).join(''), labels, measure: true };
}
