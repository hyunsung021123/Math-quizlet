// app/viz/kinds/plane.js — 2D geometry, function plots, regions, vector fields, complex plane.
// Pure: render(spec, env) -> { W, H, svg, labels, drag, toWorld }. No DOM access.
import { makeScope, num, interpolate, compileExpr } from '../expr.js';
import { convexHull2, clipPolygonHalfplane, rectPoly, lineInRect, centroid, niceStep, smoothPath, polyPath, makeRng, seedOf } from '../geom.js';
import { look, paint, esc, n, colorOf, tint, COLORS, compassFrom, hasText, dashOf } from '../core.js';
import { arrowHead } from './graph.js';

const W = 520, M = 14;

function evalFn(src, scope, vars) {
  try { const f = compileExpr(src); return (vals) => { for (const k of vars) scope[k] = vals[k]; const v = f(scope); return v; }; }
  catch (e) { return () => NaN; }
}

// resolve coordinates of named points (point elements, pointset members)
function collectPoints(els, scope, seed) {
  const pts = new Map();
  const sets = new Map();
  for (const el of els) {
    if (!el || el.id == null) continue;
    if (el.type === 'pointset') {
      let list = [];
      if (Array.isArray(el.points)) list = el.points.map(p => (Array.isArray(p) ? [num(p[0], scope), num(p[1], scope)] : p));
      else if (el.random) {
        const k = Math.max(0, Math.min(200, Math.round(num(el.random.n, scope, 0))));
        const box = Array.isArray(el.random.box) ? el.random.box : [-3, 3, -2, 2];
        const rng = makeRng(seedOf(seed) ^ seedOf(String(el.id)));
        for (let i = 0; i < k; i++) list.push([Math.round(rng.range(box[0], box[1]) * 100) / 100, Math.round(rng.range(box[2], box[3]) * 100) / 100]);
      }
      sets.set(String(el.id), list);
      list.forEach((p, i) => { if (Array.isArray(p)) pts.set(`${el.id}.${i + 1}`, p); });
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    for (const el of els) {
      if (!el || el.type !== 'point' || el.id == null || pts.has(String(el.id))) continue;
      const c = el.at;
      if (Array.isArray(c)) pts.set(String(el.id), [num(c[0], scope), num(c[1], scope)]);
      else if (typeof c === 'string' && pts.has(c)) pts.set(String(el.id), pts.get(c));
    }
  }
  // pointset members given as point ids
  for (const [id, list] of sets) sets.set(id, list.map(p => (typeof p === 'string' ? pts.get(p) || [NaN, NaN] : p)));
  for (const [id, list] of sets) list.forEach((p, i) => pts.set(`${id}.${i + 1}`, p));
  return { pts, sets };
}

function autoView(els, scope, pts, sets) {
  const xs = [], ys = [];
  const add = (p) => { if (p && Number.isFinite(p[0]) && Number.isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } };
  const C = (v) => (typeof v === 'string' ? pts.get(v) : (Array.isArray(v) ? [num(v[0], scope), num(v[1], scope)] : null));
  let fnLater = [];
  for (const el of els) {
    if (!el) continue;
    switch (el.type) {
      case 'point': case 'label': add(C(el.at)); break;
      case 'segment': case 'vector': add(C(el.from || [0, 0])); add(C(el.to)); break;
      case 'ray': add(C(el.from)); if (el.through) add(C(el.through)); break;
      case 'line': if (el.through) el.through.forEach(p => add(C(p))); if (el.point) add(C(el.point)); break;
      case 'polygon': case 'polyline': case 'hull': case 'curve': (el.points || []).forEach(p => add(C(p))); break;
      case 'pointset': (sets.get(String(el.id)) || (el.points || []).map(C)).forEach(add); break;
      case 'angle': add(C(el.at)); break;
      case 'circle': case 'arc': {
        const c = C(el.center);
        if (!c) break;
        const r = el.r !== undefined ? num(el.r, scope) : (el.through ? Math.hypot(C(el.through)[0] - c[0], C(el.through)[1] - c[1]) : 1);
        if (Number.isFinite(r)) { add([c[0] - r, c[1] - r]); add([c[0] + r, c[1] + r]); }
        break;
      }
      case 'parametric': {
        const t0 = num(el.t[0], scope), t1 = num(el.t[1], scope);
        const fx = evalFn(el.x, scope, ['t']), fy = evalFn(el.y, scope, ['t']);
        for (let i = 0; i <= 100; i++) { const t = t0 + (t1 - t0) * i / 100; const v = { t }; add([fx(v), fy(v)]); }
        delete scope.t;
        break;
      }
      case 'fn': case 'region': fnLater.push(el); break;
    }
  }
  let x0, x1;
  const domains = fnLater.map(el => el.domain).filter(Array.isArray);
  if (xs.length) { x0 = Math.min(...xs); x1 = Math.max(...xs); }
  if (domains.length) {
    for (const d of domains) { const a = num(d[0], scope), b = num(d[1], scope); x0 = x0 == null ? a : Math.min(x0, a); x1 = x1 == null ? b : Math.max(x1, b); }
  }
  if (x0 == null && fnLater.length) { x0 = -5; x1 = 5; }
  if (fnLater.length && x0 != null) {
    const fy = [];
    for (const el of fnLater) {
      const srcs = el.type === 'fn' ? [el.y] : (el.between || []);
      const d = Array.isArray(el.domain) ? [num(el.domain[0], scope), num(el.domain[1], scope)] : [x0, x1];
      for (const src of srcs) {
        const f = evalFn(src, scope, ['x']);
        for (let i = 0; i <= 120; i++) { const x = d[0] + (d[1] - d[0]) * i / 120; const y = f({ x }); if (Number.isFinite(y)) fy.push(y); }
      }
      if (el.ineqs) { /* half-planes: no extent */ }
    }
    delete scope.x;
    fy.sort((a, b) => a - b);
    if (fy.length) {
      const lo = fy[Math.floor(fy.length * 0.04)], hi = fy[Math.ceil(fy.length * 0.96) - 1];
      ys.push(lo, hi);
      xs.push(x0, x1);
    }
  }
  if (!xs.length) return [-5, 5, -5, 5];
  let X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  let w = X1 - X0, h = Y1 - Y0;
  if (w < 1e-9 && h < 1e-9) { w = h = 2; X0 -= 1; X1 += 1; Y0 -= 1; Y1 += 1; }
  else if (w < 1e-9) { X0 -= h / 2; X1 += h / 2; w = h; }
  else if (h < 1e-9) { Y0 -= w / 4; Y1 += w / 4; h = w / 2; }
  const px = w * 0.1, py = h * 0.1;
  return [X0 - px, X1 + px, Y0 - py, Y1 + py];
}

export function render(spec, env) {
  const { st, params, seed, cache } = env;
  const scope = makeScope(params, seed);
  const els = Array.isArray(spec.elements) ? spec.elements : [];
  const { pts, sets } = collectPoints(els, scope, seed);

  // view (fixed per seed so parameter changes and frames never rescale the picture)
  let view = Array.isArray(spec.view) ? spec.view.slice() : null;
  if (!view) {
    if (cache.planeSeed === seed && cache.planeView) view = cache.planeView.slice();
    else { view = autoView(els, makeScope(params, seed), pts, sets); cache.planeView = view.slice(); cache.planeSeed = seed; }
  }
  let [x0, x1, y0, y1] = view;
  const equal = spec.equal !== false;
  let H;
  if (spec.aspect) H = Math.round(W / spec.aspect);
  else if (equal) H = Math.round(Math.max(170, Math.min(480, (W - 2 * M) * (y1 - y0) / (x1 - x0) + 2 * M)));
  else H = 340;
  if (equal) {
    const s = Math.min((W - 2 * M) / (x1 - x0), (H - 2 * M) / (y1 - y0));
    const cxw = (x0 + x1) / 2, cyw = (y0 + y1) / 2;
    const hw = (W - 2 * M) / s / 2, hh = (H - 2 * M) / s / 2;
    x0 = cxw - hw; x1 = cxw + hw; y0 = cyw - hh; y1 = cyw + hh;
  }
  const sx = (W - 2 * M) / (x1 - x0), sy = (H - 2 * M) / (y1 - y0);
  const map = (p) => [M + (p[0] - x0) * sx, H - M - (p[1] - y0) * sy];
  const toWorld = (px, py) => [x0 + (px - M) / sx, y0 + (H - M - py) / sy];
  const rect = { x0, x1, y0, y1 };
  const C = (v) => {
    if (typeof v === 'string') return pts.get(v) || null;
    if (Array.isArray(v)) return [num(v[0], scope), num(v[1], scope)];
    return null;
  };
  const ok = (p) => p && Number.isFinite(p[0]) && Number.isFinite(p[1]);
  const clipId = `vzc-${env.uid || 'p'}`;
  const out = [`<defs><clipPath id="${esc(clipId)}"><rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H - 2 * M}"/></clipPath></defs>`];
  const labels = [];
  const drag = [];

  // grid & axes
  const hasFn = els.some(e => e && ['fn', 'field', 'parametric'].includes(e.type) || (e && e.type === 'region' && e.between));
  const showAxes = spec.axes !== undefined ? !!spec.axes : (hasFn || !!spec.complex);
  const stepX = typeof spec.grid === 'number' ? spec.grid : niceStep(x1 - x0, 8);
  const stepY = typeof spec.grid === 'number' ? spec.grid : (equal ? stepX : niceStep(y1 - y0, 6));
  if (spec.grid) {
    let g = '';
    for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1 + 1e-9; x += stepX) { const a = map([x, y0]), b = map([x, y1]); g += `M ${n(a[0])} ${n(a[1])} V ${n(b[1])} `; }
    for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1 + 1e-9; y += stepY) { const a = map([x0, y]), b = map([x1, y]); g += `M ${n(a[0])} ${n(a[1])} H ${n(b[0])} `; }
    out.push(`<path d="${g}" stroke="#E6E9E2" stroke-width="1" fill="none"/>`);
  }
  if (showAxes) {
    const ay = Math.min(Math.max(0, y0), y1), ax = Math.min(Math.max(0, x0), x1);
    const A0 = map([x0, ay]), A1 = map([x1, ay]), B0 = map([ax, y0]), B1 = map([ax, y1]);
    const axc = '#9AA0AE';
    out.push(`<path d="M ${n(A0[0])} ${n(A0[1])} H ${n(A1[0] - 2)} M ${n(B0[0])} ${n(B0[1])} V ${n(B1[1] + 2)}" stroke="${axc}" stroke-width="1.2" fill="none"/>`);
    out.push(arrowHead([A1[0], A1[1]], [1, 0], axc, 7), arrowHead([B1[0], B1[1]], [0, -1], axc, 7));
    if (spec.ticks !== false) {
      let t = '';
      const fmt = (v) => { const r = Math.round(v / 1e-9) * 1e-9; return String(Math.round(r * 1e6) / 1e6); };
      for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1 - stepX * 0.3; x += stepX) {
        if (Math.abs(x) < stepX * 1e-6) continue;
        const p = map([x, ay]);
        t += `<line x1="${n(p[0])}" y1="${n(p[1] - 3)}" x2="${n(p[0])}" y2="${n(p[1] + 3)}" stroke="${axc}"/>`;
        t += `<text x="${n(p[0])}" y="${n(p[1] + 14)}" text-anchor="middle" class="vz-tick">${esc(fmt(x).replace('-', '−'))}</text>`;
      }
      for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1 - stepY * 0.3; y += stepY) {
        if (Math.abs(y) < stepY * 1e-6) continue;
        const p = map([ax, y]);
        t += `<line x1="${n(p[0] - 3)}" y1="${n(p[1])}" x2="${n(p[0] + 3)}" y2="${n(p[1])}" stroke="${axc}"/>`;
        let lab = fmt(y);
        if (spec.complex) lab = lab === '1' ? 'i' : lab === '-1' ? '-i' : lab + 'i';
        t += `<text x="${n(p[0] - 6)}" y="${n(p[1] + 4)}" text-anchor="end" class="vz-tick">${esc(lab.replace('-', '−'))}</text>`;
      }
      out.push(t);
    }
    const axl = typeof spec.axes === 'object' ? spec.axes : (spec.complex ? { x: '$\\mathrm{Re}$', y: '$\\mathrm{Im}$' } : {});
    if (hasText(axl.x)) labels.push({ key: 'ax:x', x: A1[0] - 4, y: A1[1] - 6, text: axl.x, pos: 'nw', cls: 'vz-axis' });
    if (hasText(axl.y)) labels.push({ key: 'ax:y', x: B1[0] + 7, y: B1[1] + 2, text: axl.y, pos: 'se', cls: 'vz-axis' });
  }

  const front = [];
  let curKey = '';
  const lab = (el, lk, x, y, pos, extra = {}) => {
    const text = lk.label !== undefined ? lk.label : el.label;
    if (!hasText(text)) return;
    labels.push(Object.assign({ key: curKey, x, y, text: interpolate(text, scope, 2), pos, color: lk.hl ? colorOf(lk.hl) : (el.color && el.type !== 'region' && el.type !== 'polygon' ? colorOf(el.color) : null), dim: lk.dim }, extra));
  };
  const strokeAttr = (pt, extra = '') => ` stroke="${esc(pt.stroke)}" stroke-width="${n(pt.width)}"` + (pt.dash ? ` stroke-dasharray="${esc(dashOf(pt.dash, pt.width))}"` : '') + extra;
  const group = (markup, pt, id) => `<g${id != null ? ` data-id="${esc(id)}"` : ''}${pt.opacity < 1 ? ` opacity="${n(pt.opacity)}"` : ''} clip-path="url(#${esc(clipId)})">${markup}</g>`;
  const offsetLabel = (P, pos, d) => {
    const dir = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [0.72, -0.72], nw: [-0.72, -0.72], se: [0.72, 0.72], sw: [-0.72, 0.72], c: [0, 0] }[pos] || [0.72, -0.72];
    return [P[0] + dir[0] * d, P[1] + dir[1] * d];
  };
  const arrowsOn = (spec_) => (spec_ === true ? 'end' : spec_);

  els.forEach((el, i) => {
    if (!el || typeof el !== 'object') return;
    curKey = 'l:' + (el.id != null ? el.id : '#' + i);
    if (el.when !== undefined && !num(el.when, scope, 0)) return;
    const id = el.id != null ? String(el.id) : null;
    const lk = look(st, id);
    if (el.hidden === true && !(id && st.shown.has(id))) return;
    if (lk.hidden) return;
    const fillDefault = ['polygon', 'hull', 'region', 'pointset'].includes(el.type) || (el.type === 'arc' && el.sector);
    const pt = paint(el, lk, { color: el.type === 'vector' ? 'accent' : (el.type === 'field' ? 'blue' : 'primary'), width: el.type === 'field' ? 1.3 : 2, fill: fillDefault ? true : undefined });
    const target = pt.hl ? front : out;
    let g = '';
    switch (el.type) {
      case 'point': {
        const p = C(el.at);
        if (!ok(p)) return;
        const P = map(p);
        const r = (typeof pt.size === 'number' ? pt.size : 4.5) + (pt.hl ? 1.5 : 0);
        g = `<circle cx="${n(P[0])}" cy="${n(P[1])}" r="${n(r)}" fill="${el.hollow ? '#FFFFFF' : esc(pt.stroke)}" stroke="${esc(pt.stroke)}" stroke-width="${el.hollow ? 2 : 1}"/>`;
        if (el.drag && Array.isArray(el.at)) {
          const xParam = typeof el.at[0] === 'string' && Object.prototype.hasOwnProperty.call(params, el.at[0]) ? el.at[0] : null;
          const yParam = typeof el.at[1] === 'string' && Object.prototype.hasOwnProperty.call(params, el.at[1]) ? el.at[1] : null;
          if (xParam || yParam) {
            g += `<circle cx="${n(P[0])}" cy="${n(P[1])}" r="20" class="vz-drag" data-drag="${esc(id || 'p' + i)}" fill="transparent"/>`;
            g += `<circle cx="${n(P[0])}" cy="${n(P[1])}" r="${n(r + 5)}" fill="none" stroke="${esc(pt.stroke)}" stroke-opacity="0.35" stroke-width="1.5"/>`;
            drag.push({ id: id || 'p' + i, xParam, yParam });
          }
        }
        const pos = el.labelPos || 'ne';
        const L = offsetLabel(P, pos, r + 3);
        lab(el, lk, L[0], L[1], pos);
        target.push(`<g${id ? ` data-id="${esc(id)}"` : ''}${pt.opacity < 1 ? ` opacity="${n(pt.opacity)}"` : ''}>${g}</g>`);
        return;
      }
      case 'segment': case 'vector': {
        const a = C(el.type === 'vector' ? (el.from || [0, 0]) : el.from), b = C(el.to);
        if (!ok(a) || !ok(b)) return;
        const A = map(a), B = map(b);
        const mode = el.type === 'vector' ? 'end' : arrowsOn(el.arrow);
        const u = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(u[0], u[1]) || 1;
        const hs = 8 + pt.width;
        const As = mode === 'start' || mode === 'both' ? [A[0] + u[0] / L * hs * 0.7, A[1] + u[1] / L * hs * 0.7] : A;
        const Be = mode === 'end' || mode === 'both' ? [B[0] - u[0] / L * hs * 0.7, B[1] - u[1] / L * hs * 0.7] : B;
        g = `<path d="M ${n(As[0])} ${n(As[1])} L ${n(Be[0])} ${n(Be[1])}" fill="none" stroke-linecap="round"${strokeAttr(pt)}/>`;
        if (mode === 'end' || mode === 'both') g += arrowHead(B, u, pt.stroke, hs);
        if (mode === 'start' || mode === 'both') g += arrowHead(A, [-u[0], -u[1]], pt.stroke, hs);
        if (el.type === 'vector') {
          const pos = el.labelPos || compassFrom(u[0], u[1]);
          const Lp = offsetLabel(B, pos, 7);
          lab(el, lk, Lp[0], Lp[1], pos);
        } else {
          const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
          const pos = el.labelPos || compassFrom(u[1], -u[0]);
          const Lp = offsetLabel(mid, pos, 6);
          lab(el, lk, Lp[0], Lp[1], pos);
        }
        break;
      }
      case 'line': case 'ray': {
        let p, d;
        if (el.type === 'ray') {
          p = C(el.from);
          if (!ok(p)) return;
          if (el.through) { const q = C(el.through); if (!ok(q)) return; d = [q[0] - p[0], q[1] - p[1]]; }
          else d = [num(el.dir[0], scope), num(el.dir[1], scope)];
        } else if (el.through) {
          p = C(el.through[0]); const q = C(el.through[1]);
          if (!ok(p) || !ok(q)) return;
          d = [q[0] - p[0], q[1] - p[1]];
        } else if (el.normal) {
          const a = num(el.normal[0], scope), b = num(el.normal[1], scope), c = num(el.offset == null ? 0 : el.offset, scope);
          const nn = a * a + b * b;
          if (!(nn > 0)) return;
          p = [a * c / nn, b * c / nn]; d = [-b, a];
        } else {
          p = C(el.point); d = [num(el.dir[0], scope), num(el.dir[1], scope)];
        }
        if (!ok(p) || !ok(d)) return;
        const seg = lineInRect(p, d, rect, el.type === 'ray');
        if (!seg) return;
        const A = map(seg[0]), B = map(seg[1]);
        g = `<path d="M ${n(A[0])} ${n(A[1])} L ${n(B[0])} ${n(B[1])}" fill="none"${strokeAttr(pt)}/>`;
        // label near the upper end of a line (the far end of a ray), on the side away from the centre
        const [S0, S1] = el.type === 'line' && B[1] > A[1] + 1 ? [B, A] : [A, B];
        const u = [S1[0] - S0[0], S1[1] - S0[1]];
        const at = [S0[0] + u[0] * 0.86, S0[1] + u[1] * 0.86];
        let nx = u[1], ny = -u[0];
        if (nx * (at[0] - W / 2) + ny * (at[1] - H / 2) < 0) { nx = -nx; ny = -ny; }
        const pos = el.labelPos || compassFrom(nx, ny);
        const Lp = offsetLabel(at, pos, 6);
        lab(el, lk, Lp[0], Lp[1], pos);
        break;
      }
      case 'polygon': case 'polyline': case 'hull': {
        let P = (el.points || []).map(C).filter(ok);
        if (el.type === 'hull') P = convexHull2(P).map(k => P[k]);
        if (P.length < 2) return;
        const closed = el.type !== 'polyline';
        const mp = P.map(map);
        g = `<path d="${polyPath(mp, closed)}" fill="${closed ? esc(pt.fill) : 'none'}" stroke-linejoin="round"${strokeAttr(pt)}/>`;
        if (el.type === 'polyline' && el.arrow) {
          const a = mp[mp.length - 2], b = mp[mp.length - 1];
          g += arrowHead(b, [b[0] - a[0], b[1] - a[1]], pt.stroke, 8 + pt.width);
        }
        const c = closed ? map(centroid(P)) : mp[Math.floor(mp.length / 2)];
        lab(el, lk, c[0], c[1], el.labelPos || 'c');
        break;
      }
      case 'circle': {
        const c = C(el.center);
        if (!ok(c)) return;
        let r = el.r !== undefined ? num(el.r, scope) : NaN;
        if (el.through !== undefined) { const q = C(el.through); if (ok(q)) r = Math.hypot(q[0] - c[0], q[1] - c[1]); }
        if (!(r > 0)) return;
        const P = map(c);
        g = `<ellipse cx="${n(P[0])}" cy="${n(P[1])}" rx="${n(r * sx)}" ry="${n(r * sy)}" fill="${esc(pt.fill)}"${strokeAttr(pt)}/>`;
        const pos = el.labelPos || 'ne';
        const a = { n: 90, s: -90, e: 0, w: 180, ne: 45, nw: 135, se: -45, sw: -135, c: 0 }[pos] * Math.PI / 180;
        const Lp = pos === 'c' ? P : offsetLabel(map([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]), pos, 5);
        lab(el, lk, Lp[0], Lp[1], pos);
        break;
      }
      case 'arc': {
        const c = C(el.center), r = num(el.r, scope), a0 = num(el.start, scope) * Math.PI / 180, a1 = num(el.end, scope) * Math.PI / 180;
        if (!ok(c) || !(r > 0) || !Number.isFinite(a0) || !Number.isFinite(a1)) return;
        const N = Math.max(8, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 48)));
        const P = [];
        for (let k = 0; k <= N; k++) { const a = a0 + (a1 - a0) * k / N; P.push(map([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)])); }
        const C0 = map(c);
        const d = el.sector ? `M ${n(C0[0])} ${n(C0[1])} L ` + P.map(q => `${n(q[0])} ${n(q[1])}`).join(' L ') + ' Z' : polyPath(P, false);
        g = `<path d="${d}" fill="${el.sector ? esc(pt.fill) : 'none'}"${strokeAttr(pt)}/>`;
        if (el.arrow) { const a = P[P.length - 2], b = P[P.length - 1]; g += arrowHead(b, [b[0] - a[0], b[1] - a[1]], pt.stroke, 8 + pt.width); }
        const am = (a0 + a1) / 2;
        const Mp = map([c[0] + r * Math.cos(am), c[1] + r * Math.sin(am)]);
        const pos = el.labelPos || compassFrom(Math.cos(am), -Math.sin(am));
        const Lp = offsetLabel(Mp, pos, 5);
        lab(el, lk, Lp[0], Lp[1], pos);
        break;
      }
      case 'angle': {
        const B = C(el.at), A = C(el.from), Cc = C(el.to);
        if (!ok(B) || !ok(A) || !ok(Cc)) return;
        const Pb = map(B), Pa = map(A), Pc = map(Cc);
        const u1 = unit([Pa[0] - Pb[0], Pa[1] - Pb[1]]), u2 = unit([Pc[0] - Pb[0], Pc[1] - Pb[1]]);
        const r = typeof el.r === 'number' ? el.r : 22;
        let d;
        const bis = unit([u1[0] + u2[0], u1[1] + u2[1]]);
        if (el.right) {
          const q = r * 0.62;
          const p1 = [Pb[0] + u1[0] * q, Pb[1] + u1[1] * q], p3 = [Pb[0] + u2[0] * q, Pb[1] + u2[1] * q];
          const p2 = [p1[0] + u2[0] * q, p1[1] + u2[1] * q];
          d = `M ${n(p1[0])} ${n(p1[1])} L ${n(p2[0])} ${n(p2[1])} L ${n(p3[0])} ${n(p3[1])}`;
          g = `<path d="M ${n(Pb[0])} ${n(Pb[1])} L ${n(p1[0])} ${n(p1[1])} L ${n(p2[0])} ${n(p2[1])} L ${n(p3[0])} ${n(p3[1])} Z" fill="${esc(tint(pt.hl || el.color || 'primary', 0.12))}" stroke="none"/>` +
            `<path d="${d}" fill="none" stroke="${esc(pt.stroke)}" stroke-width="${n(Math.max(1.2, pt.width * 0.7))}"/>`;
        } else {
          const s1 = [Pb[0] + u1[0] * r, Pb[1] + u1[1] * r], s2 = [Pb[0] + u2[0] * r, Pb[1] + u2[1] * r];
          const crs = u1[0] * u2[1] - u1[1] * u2[0];
          const sweep = crs > 0 ? 1 : 0;
          d = `M ${n(s1[0])} ${n(s1[1])} A ${n(r)} ${n(r)} 0 0 ${sweep} ${n(s2[0])} ${n(s2[1])}`;
          g = `<path d="M ${n(Pb[0])} ${n(Pb[1])} L ${n(s1[0])} ${n(s1[1])} A ${n(r)} ${n(r)} 0 0 ${sweep} ${n(s2[0])} ${n(s2[1])} Z" fill="${esc(tint(pt.hl || el.color || 'primary', 0.12))}" stroke="none"/>` +
            `<path d="${d}" fill="none" stroke="${esc(pt.stroke)}" stroke-width="${n(Math.max(1.2, pt.width * 0.7))}"/>`;
        }
        const Lp = [Pb[0] + bis[0] * (r + 11), Pb[1] + bis[1] * (r + 11)];
        lab(el, lk, Lp[0], Lp[1], el.labelPos || 'c');
        break;
      }
      case 'curve': {
        const P = (el.points || []).map(C).filter(ok).map(map);
        if (P.length < 2) return;
        g = `<path d="${smoothPath(P, !!el.closed)}" fill="${el.closed && el.fill ? esc(pt.fill) : 'none'}" stroke-linecap="round" stroke-linejoin="round"${strokeAttr(pt)}/>`;
        if (el.arrow) {
          const k = Math.max(0, Math.floor((P.length - (el.closed ? 1 : 2)) / 2));
          const a = P[k], b = P[(k + 1) % P.length];
          g += arrowHead([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [b[0] - a[0], b[1] - a[1]], pt.stroke, 9 + pt.width);
        }
        const m = P[Math.floor(P.length / 2)];
        lab(el, lk, m[0], m[1], el.labelPos || 'ne');
        break;
      }
      case 'fn': case 'parametric': {
        const N = el.samples || (el.type === 'fn' ? 320 : 240);
        const pieces = [];
        let cur = [];
        const span = y1 - y0;
        const clampY = (y) => Math.max(y0 - 3 * span, Math.min(y1 + 3 * span, y));
        let arrowSeg = null;
        const vis = []; // screen points comfortably inside the frame (label candidates)
        const inner = (P) => P[0] > M + 30 && P[0] < W - M - 30 && P[1] > M + 18 && P[1] < H - M - 18;
        if (el.type === 'fn') {
          const f = evalFn(el.y, scope, ['x']);
          const d0 = Array.isArray(el.domain) ? Math.max(x0, num(el.domain[0], scope)) : x0;
          const d1 = Array.isArray(el.domain) ? Math.min(x1, num(el.domain[1], scope)) : x1;
          if (!(d1 > d0)) return;
          let prev = null;
          for (let k = 0; k <= N; k++) {
            const x = d0 + (d1 - d0) * k / N, y = f({ x });
            if (!Number.isFinite(y)) { if (cur.length > 1) pieces.push(cur); cur = []; prev = null; continue; }
            if (prev != null && Math.abs(y - prev) > 2.5 * span && ((y > y1 && prev < y0) || (y < y0 && prev > y1))) { if (cur.length > 1) pieces.push(cur); cur = []; }
            cur.push(map([x, clampY(y)]));
            if (y >= y0 && y <= y1) { const P = map([x, y]); if (inner(P)) vis.push(P); }
            prev = y;
          }
          delete scope.x;
        } else {
          const t0 = num(el.t[0], scope), t1 = num(el.t[1], scope);
          const fx = evalFn(el.x, scope, ['t']), fy = evalFn(el.y, scope, ['t']);
          let prevP = null;
          for (let k = 0; k <= N; k++) {
            const t = t0 + (t1 - t0) * k / N, v = { t };
            const x = fx(v), y = fy(v);
            if (!Number.isFinite(x) || !Number.isFinite(y)) { if (cur.length > 1) pieces.push(cur); cur = []; prevP = null; continue; }
            const P = map([x, clampY(y)]);
            if (prevP && Math.hypot(P[0] - prevP[0], P[1] - prevP[1]) > 4 * (W + H)) { if (cur.length > 1) pieces.push(cur); cur = []; }
            cur.push(P);
            if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && inner(P)) vis.push(P);
            if (k === Math.floor(N / 2) && prevP) arrowSeg = [prevP, P];
            prevP = P;
          }
          delete scope.t;
        }
        if (cur.length > 1) pieces.push(cur);
        if (!pieces.length) return;
        g = `<path d="${pieces.map(pc => polyPath(pc, false)).join(' ')}" fill="none" stroke-linejoin="round" stroke-linecap="round"${strokeAttr(pt)}/>`;
        if (el.arrow && arrowSeg) g += arrowHead(arrowSeg[1], [arrowSeg[1][0] - arrowSeg[0][0], arrowSeg[1][1] - arrowSeg[0][1]], pt.stroke, 9 + pt.width);
        if (vis.length) { // near the end of the visible part, beside the curve, on the side away from the centre
          const k = vis.length - 1 - Math.floor(vis.length * 0.06);
          const A = vis[Math.max(0, k - 3)], B = vis[Math.min(vis.length - 1, k + 3)], Pm = vis[k];
          let nx = A[1] - B[1], ny = B[0] - A[0];
          const L = Math.hypot(nx, ny) || 1;
          nx /= L; ny /= L;
          if (nx * (Pm[0] - W / 2) + ny * (Pm[1] - H / 2) < 0) { nx = -nx; ny = -ny; }
          lab(el, lk, Pm[0] + nx * 5, Pm[1] + ny * 5, el.labelPos || compassFrom(nx, ny));
        }
        break;
      }
      case 'field': {
        const step = el.step ? num(el.step, scope) : niceStep(x1 - x0, 14);
        if (!(step > 0) || (x1 - x0) / step > 60 || (y1 - y0) / step > 60) return;
        const fx = evalFn(el.dx, scope, ['x', 'y']), fy = evalFn(el.dy, scope, ['x', 'y']);
        const vecs = [];
        let maxL = 0;
        for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) {
          const v = { x, y }, a = fx(v), b = fy(v);
          if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
          const L = Math.hypot(a, b);
          maxL = Math.max(maxL, L);
          vecs.push([x, y, a, b, L]);
        }
        delete scope.x; delete scope.y;
        const len = 0.42 * step;
        let body = '';
        for (const [x, y, a, b, L] of vecs) {
          if (L < 1e-12) { const P = map([x, y]); body += `<circle cx="${n(P[0])}" cy="${n(P[1])}" r="1.3" fill="${esc(pt.stroke)}"/>`; continue; }
          const k = el.normalize === false ? len / (maxL || 1) : len / L;
          const P = map([x - a * k / 2, y - b * k / 2]), Q = map([x + a * k / 2, y + b * k / 2]);
          body += `<path d="M ${n(P[0])} ${n(P[1])} L ${n(Q[0])} ${n(Q[1])}"${strokeAttr(pt)}/>` + arrowHead(Q, [Q[0] - P[0], Q[1] - P[1]], pt.stroke, 5);
        }
        g = body;
        break;
      }
      case 'region': {
        let poly = null;
        let edgesOn = [];
        if (Array.isArray(el.ineqs)) {
          const pad = { x0: x0 - (x1 - x0), x1: x1 + (x1 - x0), y0: y0 - (y1 - y0), y1: y1 + (y1 - y0) };
          poly = rectPoly(pad);
          const Q = el.ineqs.map(q => q.map(c => num(c, scope)));
          for (const [a, b, c] of Q) { if ([a, b, c].every(Number.isFinite)) poly = clipPolygonHalfplane(poly, a, b, c); }
          if (poly.length < 3) return;
          for (let k = 0; k < poly.length; k++) {
            const p = poly[k], q = poly[(k + 1) % poly.length];
            const onSome = Q.some(([a, b, c]) => {
              const s = Math.hypot(a, b) || 1;
              return Math.abs(a * p[0] + b * p[1] - c) / s < 1e-7 * (1 + Math.abs(c)) && Math.abs(a * q[0] + b * q[1] - c) / s < 1e-7 * (1 + Math.abs(c));
            });
            if (onSome) edgesOn.push([map(p), map(q)]);
          }
        } else if (Array.isArray(el.between)) {
          const lo = evalFn(el.between[0], scope, ['x']), hi = evalFn(el.between[1], scope, ['x']);
          const d0 = num(el.domain[0], scope), d1 = num(el.domain[1], scope);
          const N = el.samples || 160;
          const top = [], bot = [];
          for (let k = 0; k <= N; k++) {
            const x = d0 + (d1 - d0) * k / N, a = lo({ x }), b = hi({ x });
            if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
            const span = y1 - y0;
            bot.push([x, Math.max(y0 - span, Math.min(y1 + span, a))]); top.push([x, Math.max(y0 - span, Math.min(y1 + span, b))]);
          }
          delete scope.x;
          if (top.length < 2) return;
          poly = top.concat(bot.reverse());
        }
        if (!poly) return;
        const mp = poly.map(map);
        g = `<path d="${polyPath(mp, true)}" fill="${esc(pt.fill)}" stroke="none"/>`;
        if (edgesOn.length && el.width !== 0) g += `<path d="${edgesOn.map(([a, b]) => `M ${n(a[0])} ${n(a[1])} L ${n(b[0])} ${n(b[1])}`).join(' ')}" fill="none" stroke-linecap="round"${strokeAttr(pt)}/>`;
        else if (el.width) g += `<path d="${polyPath(mp, true)}" fill="none"${strokeAttr(pt)}/>`;
        // label at the centroid of the visible part
        let vis = poly;
        for (const [a, b, c] of [[1, 0, x1], [-1, 0, -x0], [0, 1, y1], [0, -1, -y0]]) vis = clipPolygonHalfplane(vis, a, b, c);
        if (vis.length >= 3) { const cc = map(centroid(vis)); lab(el, lk, cc[0], cc[1], el.labelPos || 'c'); }
        break;
      }
      case 'pointset': {
        const list = sets.get(String(el.id)) || (el.points || []).map(C);
        const P = list.map(p => (ok(p) ? p : null));
        let body = '';
        let hullShown = false;
        if (el.hull) {
          const valid = P.filter(Boolean);
          const hullIdx = convexHull2(valid);
          const lh = look(st, `${id}.hull`, [id]);
          hullShown = !lh.hidden;
          if (!lh.hidden && hullIdx.length >= 2) {
            const ph = paint({ color: el.color, fill: el.fill === undefined ? true : el.fill }, lh, { color: 'primary', width: 2, fill: true });
            body += `<path d="${polyPath(hullIdx.map(k => map(valid[k])), true)}" fill="${esc(ph.fill)}" stroke-linejoin="round" stroke="${esc(ph.stroke)}" stroke-width="${n(ph.width)}"${ph.opacity < 1 ? ` opacity="${n(ph.opacity)}"` : ''}/>`;
          }
        }
        const onHull = new Set();
        if (hullShown) { const valid = P.filter(Boolean); for (const k of convexHull2(valid)) onHull.add(valid[k]); }
        P.forEach((p, k) => {
          if (!p) return;
          const sid = `${id}.${k + 1}`;
          const lp = look(st, sid, [id]);
          if (lp.hidden) return;
          const pp = paint({ color: el.color }, lp, { color: hullShown && !onHull.has(p) ? 'gray' : 'primary' });
          const Pp = map(p);
          const r = (typeof el.size === 'number' ? el.size : 4) + (pp.hl ? 1.5 : 0);
          body += `<circle data-id="${esc(sid)}" cx="${n(Pp[0])}" cy="${n(Pp[1])}" r="${n(r)}" fill="${esc(pp.stroke)}"${pp.opacity < 1 ? ` opacity="${n(pp.opacity)}"` : ''}/>`;
          let t = lp.label;
          if (t === undefined) t = Array.isArray(el.labels) ? el.labels[k] : (el.labels ? String(k + 1) : null);
          if (hasText(t)) labels.push({ key: 'l:' + sid, x: Pp[0] + 4, y: Pp[1] - 4, text: t, pos: 'ne', color: pp.hl ? colorOf(pp.hl) : null, dim: lp.dim, cls: 'vz-small' });
        });
        g = body;
        break;
      }
      case 'label': {
        const p = C(el.at);
        if (!ok(p)) return;
        const P = map(p);
        const text = lk.label !== undefined ? lk.label : el.text;
        if (hasText(text)) labels.push({ key: 'l:' + (id || 't' + i), x: P[0], y: P[1], text: interpolate(text, scope, 2), pos: el.labelPos || 'c', color: lk.hl ? colorOf(lk.hl) : (el.color ? colorOf(el.color) : null), dim: lk.dim });
        return;
      }
      default: return;
    }
    if (g) target.push(group(g, pt, id));
  });
  return { W, H, svg: out.concat(front).join(''), labels, drag, toWorld, view: [x0, x1, y0, y1] };
}

function unit(v) { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
