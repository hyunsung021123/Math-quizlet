// app/viz/kinds/graph.js — vertices & edges (named generators, automatic layouts, frames).
// Pure: render(spec, env) -> { W, H, svg, labels }. No DOM access.
import { graphModel } from '../../../shared/viz-spec.js';
import { layoutGraph } from '../geom.js';
import { makeScope, num } from '../expr.js';
import { look, paint, esc, n, colorOf, lighten, darken, COLORS, compassFrom, hasText } from '../core.js';

const W = 520;

function shortLabel(t) {
  if (t == null) return true;
  const s = String(t).replace(/\$/g, '').replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}_^\s]/g, '');
  return s.length <= 3;
}

export function render(spec, env) {
  const { st, params, seed, cache } = env;
  const model = graphModel(spec, params, seed);
  const scope = makeScope(params, seed);
  const ids = model.order;
  const pairs = model.edges.map(e => [e.from, e.to]);

  // layout (cached per structure + params + seed so frames don't move vertices)
  const fixed = new Map();
  for (const id of ids) {
    const v = model.vertices.get(id);
    if (Array.isArray(v.at)) fixed.set(id, [num(v.at[0], scope, 0), num(v.at[1], scope, 0)]);
    else if (v.genAt) fixed.set(id, v.genAt);
  }
  let layout = spec.layout || 'auto';
  if (layout === 'auto' && model.gen) {
    const allFixed = ids.every(id => fixed.has(id));
    layout = allFixed ? 'given' : (model.gen.layout === 'given' ? 'auto' : model.gen.layout);
  }
  const key = JSON.stringify([ids, pairs, layout, [...fixed.entries()], spec.parts, spec.layers, spec.root, spec.direction, spec.cols, seed]);
  let pos;
  if (cache.graphKey === key) pos = cache.graphPos;
  else {
    const opts = { layout, fixed: layout === 'circle' || layout === 'grid' || layout === 'bipartite' || layout === 'layered' || layout === 'tree' ? new Map() : fixed,
      parts: spec.parts ? spec.parts.map(p => p.map(String)) : (model.gen && model.gen.parts), layers: spec.layers ? spec.layers.map(l => l.map(String)) : undefined,
      root: spec.root, direction: spec.direction, cols: spec.cols, seed, directed: !!spec.directed };
    pos = layoutGraph(ids, pairs, opts);
    cache.graphKey = key; cache.graphPos = pos;
  }

  // fit
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const id of ids) { const p = pos.get(id); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  if (!ids.length) { x0 = y0 = -1; x1 = y1 = 1; }
  const M = 36;
  const bw = x1 - x0, bh = y1 - y0;
  let H;
  if (spec.aspect) H = Math.round(W / spec.aspect);
  else if (bw < 1e-9 && bh < 1e-9) H = 200;
  else if (bw < 1e-9) H = 400;
  else H = Math.round(Math.max(170, Math.min(440, (W - 2 * M) * (bh / bw) + 2 * M)));
  const sx = bw > 1e-9 ? (W - 2 * M) / bw : Infinity, sy = bh > 1e-9 ? (H - 2 * M) / bh : Infinity;
  let s = Math.min(sx, sy, 190);
  if (!Number.isFinite(s)) s = 100;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const P = new Map(ids.map(id => { const p = pos.get(id); return [id, [W / 2 + (p[0] - mx) * s, H / 2 - (p[1] - my) * s]]; }));
  const cx = W / 2, cy = H / 2;

  // labels & vertex shape
  const baseLabel = (id) => {
    const v = model.vertices.get(id);
    if (v.label != null) return String(v.label);
    return spec.showIds ? id : null;
  };
  let shape = spec.vertexShape;
  if (!shape) {
    const ls = ids.map(baseLabel).filter(hasText);
    shape = ls.length && ls.every(shortLabel) ? 'circle' : 'dot';
  }
  const R0 = shape === 'circle' ? 13 : 5.5;

  if (st.focus) { // focusing an edge keeps its endpoints bright
    for (const e of model.edges) if (st.focus.has(e.id)) { st.focus.add(e.from); st.focus.add(e.to); }
  }
  const vLook = new Map(ids.map(id => [id, look(st, id)]));
  const labels = [];
  const edgeParts = [[], [], []]; // dim, normal, highlighted
  const vertParts = [[], [], []];

  // parallel edge grouping
  const groups = new Map();
  for (const e of model.edges) {
    if (e.from === e.to) continue;
    const k = e.from < e.to ? e.from + '\u0001' + e.to : e.to + '\u0001' + e.from;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const autoBend = new Map();
  for (const [, g] of groups) {
    if (g.length < 2) continue;
    g.forEach((e, k) => {
      let b = (k - (g.length - 1) / 2) * 0.28;
      if (e.from > e.to) b = -b;
      autoBend.set(e, b);
    });
  }
  // loop count per vertex
  const loopIdx = new Map();

  for (const e of model.edges) {
    const lk = look(st, e.id);
    const la = vLook.get(e.from), lb = vLook.get(e.to);
    if (!la || !lb) continue;
    const baseHidden = e.hidden === true && !st.shown.has(e.id);
    if (lk.hidden || baseHidden || la.hidden || lb.hidden) continue;
    const pt = paint(e, lk, { color: 'primary', width: 2 });
    const directed = e.directed != null ? !!e.directed : !!spec.directed;
    const A = P.get(e.from), B = P.get(e.to);
    const ra = vRadius(model.vertices.get(e.from), R0), rb = vRadius(model.vertices.get(e.to), R0);
    let d, labelAt, tip = null, tdir = null;
    if (e.from === e.to) {
      const k = (loopIdx.get(e.from) || 0); loopIdx.set(e.from, k + 1);
      let ang = Math.atan2(A[1] - cy, A[0] - cx);
      if (Math.hypot(A[0] - cx, A[1] - cy) < 1) ang = -Math.PI / 2;
      ang += k * 0.9;
      const L = 30 + k * 6, spread = 0.55;
      const u1 = [Math.cos(ang - spread), Math.sin(ang - spread)], u2 = [Math.cos(ang + spread), Math.sin(ang + spread)];
      const s1 = [A[0] + u1[0] * ra, A[1] + u1[1] * ra], s2 = [A[0] + u2[0] * ra, A[1] + u2[1] * ra];
      const c1 = [A[0] + u1[0] * (ra + L * 1.5), A[1] + u1[1] * (ra + L * 1.5)], c2 = [A[0] + u2[0] * (ra + L * 1.5), A[1] + u2[1] * (ra + L * 1.5)];
      d = `M ${n(s1[0])} ${n(s1[1])} C ${n(c1[0])} ${n(c1[1])}, ${n(c2[0])} ${n(c2[1])}, ${n(s2[0])} ${n(s2[1])}`;
      labelAt = [A[0] + Math.cos(ang) * (ra + L * 1.15), A[1] + Math.sin(ang) * (ra + L * 1.15)];
      if (directed) { tip = s2; tdir = [s2[0] - c2[0], s2[1] - c2[1]]; }
    } else {
      const bend = typeof e.bend === 'number' ? e.bend : (autoBend.get(e) || 0);
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      const ctrl = [(A[0] + B[0]) / 2 + nx * bend * L, (A[1] + B[1]) / 2 + ny * bend * L];
      const ua = unit(bend ? [ctrl[0] - A[0], ctrl[1] - A[1]] : [dx, dy]);
      const ub = unit(bend ? [ctrl[0] - B[0], ctrl[1] - B[1]] : [-dx, -dy]);
      const gap = directed ? 3 : 0;
      const S = [A[0] + ua[0] * ra, A[1] + ua[1] * ra];
      const E = [B[0] + ub[0] * (rb + gap), B[1] + ub[1] * (rb + gap)];
      const back = directed ? 6 + pt.width : 0; // shaft stops inside the arrowhead
      const El = [E[0] + ub[0] * back, E[1] + ub[1] * back];
      if (bend) {
        d = `M ${n(S[0])} ${n(S[1])} Q ${n(ctrl[0])} ${n(ctrl[1])} ${n(El[0])} ${n(El[1])}`;
        labelAt = [0.25 * S[0] + 0.5 * ctrl[0] + 0.25 * E[0], 0.25 * S[1] + 0.5 * ctrl[1] + 0.25 * E[1]];
      } else {
        d = `M ${n(S[0])} ${n(S[1])} L ${n(El[0])} ${n(El[1])}`;
        labelAt = [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2];
      }
      if (directed) { tip = E; tdir = [-ub[0], -ub[1]]; }
    }
    let out = `<path d="${d}" fill="none" stroke="${esc(pt.stroke)}" stroke-width="${n(pt.width)}" stroke-linecap="round"` +
      (pt.dash ? ` stroke-dasharray="${esc(dashOfW(pt.dash, pt.width))}"` : '') + '/>';
    if (tip) out += arrowHead(tip, tdir, pt.stroke, 8 + pt.width * 1.3);
    const bucket = pt.hl ? 2 : (lk.dim ? 0 : 1);
    edgeParts[bucket].push(wrap(out, pt.opacity, e.id));
    const text = lk.label !== undefined ? lk.label : (e.label != null ? String(e.label) : null);
    if (hasText(text)) labels.push({ key: 'e:' + e.id, x: labelAt[0], y: labelAt[1], text, pos: 'c', cls: 'vz-chip', color: pt.hl ? colorOf(pt.hl) : null, dim: lk.dim });
  }

  for (const id of ids) {
    const v = model.vertices.get(id);
    const lk = vLook.get(id);
    const baseHidden = v.hidden === true && !st.shown.has(id);
    if (lk.hidden || baseHidden) continue;
    const p = P.get(id);
    const pt = paint(v, lk, { color: 'primary', width: 2 });
    const r = vRadius(v, R0) + (pt.hl ? 1.5 : 0);
    let fill, stroke = pt.stroke;
    const baseCol = colorOf(v.color || (lk.style && lk.style.color) || 'primary');
    const fillName = (lk.style && lk.style.fill) || v.fill;
    if (shape === 'circle') {
      if (pt.hl) { fill = colorOf(pt.hl, COLORS.accent); stroke = darken(fill, 0.15); }
      else if (fillName && fillName !== 'none' && fillName !== true) fill = lighten(colorOf(fillName), 0.55);
      else fill = '#FFFFFF';
    } else {
      fill = pt.hl ? colorOf(pt.hl) : (fillName && fillName !== 'none' && fillName !== true ? colorOf(fillName) : baseCol);
      stroke = '#FFFFFF';
    }
    const sw = shape === 'circle' ? (pt.hl ? 2.5 : 2) : 1.5;
    const el = `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r)}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${sw}"/>`;
    vertParts[pt.hl ? 2 : (lk.dim ? 0 : 1)].push(wrap(el, pt.opacity, id));
    const text = lk.label !== undefined ? lk.label : baseLabel(id);
    if (!hasText(text)) continue;
    if (shape === 'circle' && shortLabel(text)) {
      labels.push({ key: 'v:' + id, x: p[0], y: p[1], text, pos: 'c', cls: pt.hl ? 'vz-on-fill' : '', dim: lk.dim });
    } else {
      const lp = v.labelPos || compassFrom(p[0] - cx, p[1] - cy);
      const off = r + 5;
      const dir = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [0.72, -0.72], nw: [-0.72, -0.72], se: [0.72, 0.72], sw: [-0.72, 0.72], c: [0, 0] }[lp];
      labels.push({ key: 'v:' + id, x: p[0] + dir[0] * off, y: p[1] + dir[1] * off, text, pos: lp, color: pt.hl ? colorOf(pt.hl) : null, dim: lk.dim });
    }
  }
  const svg = edgeParts.flat().join('') + vertParts.flat().join('');
  return { W, H, svg, labels };
}

function vRadius(v, R0) { return typeof v.size === 'number' ? v.size : R0; }
function unit(v) { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
function wrap(markup, opacity, id) {
  return `<g data-id="${esc(id)}"${opacity < 1 ? ` opacity="${n(opacity)}"` : ''}>${markup}</g>`;
}
function dashOfW(d, w) {
  if (d === true) return `${n(w * 2.6)},${n(w * 2)}`;
  if (d === 'dot') return `0.5,${n(w * 2.4)}`;
  return String(d);
}
export function arrowHead(tip, dir, color, size = 10) {
  const u = unit(dir);
  const bx = tip[0] - u[0] * size, by = tip[1] - u[1] * size;
  const nx = -u[1] * size * 0.45, ny = u[0] * size * 0.45;
  return `<polygon points="${n(tip[0])},${n(tip[1])} ${n(bx + nx)},${n(by + ny)} ${n(bx - nx)},${n(by - ny)}" fill="${esc(color)}"/>`;
}
