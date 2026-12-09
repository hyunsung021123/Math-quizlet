// app/viz/kinds/space.js — 3D scenes: points, segments, faces, convex polyhedra (3D hull), curves, surfaces.
// z is up. Orthographic camera by default (env.camera = {az, el, perspective, zoom}); painter's algorithm
// (back-to-front by depth); convex polyhedra draw hidden edges dashed.
// Pure: render(spec, env) -> { W, H, svg, labels }. No DOM access.
import { makeScope, num, interpolate, compileExpr } from '../expr.js';
import { hull3d, camera as camBasis, project3, smoothPath, polyPath, sub3, cross3, dot3, len3 } from '../geom.js';
import { look, paint, esc, n, colorOf, tint, lighten, hasText, dashOf, COLORS } from '../core.js';
import { arrowHead } from './graph.js';

const W = 520;
export const DEFAULT_CAMERA = { az: 30, el: 20, perspective: false, zoom: 1 };

function fn3(src, scope, vars) {
  try { const f = compileExpr(src); return (vals) => { for (const k of vars) scope[k] = vals[k]; return f(scope); }; }
  catch (e) { return () => NaN; }
}

function namedPoints(els, scope) {
  const pts = new Map();
  for (const el of els) {
    if (!el || el.id == null) continue;
    if (el.type === 'polyhedron' && Array.isArray(el.points)) {
      const names = Array.isArray(el.names) && el.names.length === el.points.length ? el.names.map(String) : el.points.map((_, i) => String(i + 1));
      el.points.forEach((p, i) => { if (Array.isArray(p)) pts.set(`${el.id}.${names[i]}`, p.map(c => num(c, scope))); });
    }
  }
  for (let pass = 0; pass < 3; pass++) for (const el of els) {
    if (!el || el.type !== 'point' || el.id == null || pts.has(String(el.id))) continue;
    if (Array.isArray(el.at)) pts.set(String(el.id), el.at.map(c => num(c, scope)));
    else if (typeof el.at === 'string' && pts.has(el.at)) pts.set(String(el.id), pts.get(el.at));
  }
  return pts;
}

function sampleCurve(el, scope) {
  const N = el.samples || 160;
  const t0 = num(el.t[0], scope), t1 = num(el.t[1], scope);
  const fx = fn3(el.x, scope, ['t']), fy = fn3(el.y, scope, ['t']), fz = fn3(el.z, scope, ['t']);
  const out = [];
  for (let k = 0; k <= N; k++) { const t = t0 + (t1 - t0) * k / N, v = { t }; out.push([fx(v), fy(v), fz(v)]); }
  delete scope.t;
  return out;
}
function sampleSurface(el, scope, nu, nv) {
  const u0 = num(el.u[0], scope), u1 = num(el.u[1], scope), v0 = num(el.v[0], scope), v1 = num(el.v[1], scope);
  const fx = fn3(el.x, scope, ['u', 'v']), fy = fn3(el.y, scope, ['u', 'v']), fz = fn3(el.z, scope, ['u', 'v']);
  const G = [];
  for (let i = 0; i <= nu; i++) {
    const row = [];
    for (let j = 0; j <= nv; j++) { const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv, s = { u, v }; row.push([fx(s), fy(s), fz(s)]); }
    G.push(row);
  }
  delete scope.u; delete scope.v;
  return G;
}
const ok3 = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

function boundingSphere(els, scope, pts, axes) {
  const all = [];
  const C = (v) => (typeof v === 'string' ? pts.get(v) : (Array.isArray(v) ? v.map(c => num(c, scope)) : null));
  for (const el of els) {
    if (!el) continue;
    switch (el.type) {
      case 'point': case 'label': all.push(C(el.at)); break;
      case 'segment': case 'vector': all.push(C(el.from || [0, 0, 0]), C(el.to)); break;
      case 'polygon': case 'polyhedron': (el.points || []).forEach(p => all.push(C(p))); break;
      case 'curve': if (el.points) el.points.forEach(p => all.push(C(p))); else sampleCurve(Object.assign({}, el, { samples: 40 }), scope).forEach(p => all.push(p)); break;
      case 'surface': sampleSurface(el, scope, 8, 8).forEach(r => r.forEach(p => all.push(p))); break;
    }
  }
  const P = all.filter(ok3);
  if (axes) P.push([0, 0, 0]);
  if (!P.length) return { center: [0, 0, 0], radius: 1 };
  const lo = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])));
  const center = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2);
  let radius = 0;
  for (const p of P) radius = Math.max(radius, len3(sub3(p, center)));
  if (axes) {
    const L = typeof axes === 'object' && axes.length ? axes.length : null;
    if (L) for (const e of [[L, 0, 0], [0, L, 0], [0, 0, L]]) radius = Math.max(radius, len3(sub3(e, center)) + 0.1 * L);
  }
  return { center, radius: radius || 1 };
}

export function render(spec, env) {
  const { st, params, seed, cache } = env;
  const cam = Object.assign({}, DEFAULT_CAMERA, spec.camera || {}, env.camera || {});
  const scope = makeScope(params, seed);
  const els = Array.isArray(spec.elements) ? spec.elements : [];
  const pts = namedPoints(els, scope);
  const C = (v) => (typeof v === 'string' ? pts.get(v) || null : (Array.isArray(v) ? v.map(c => num(c, scope)) : null));

  if (cache.spaceSeed !== seed || !cache.sphere) {
    cache.sphere = boundingSphere(els, makeScope(params, seed), namedPoints(els, makeScope(params, seed)), spec.axes);
    cache.spaceSeed = seed;
  }
  const { center, radius } = cache.sphere;
  const H = spec.aspect ? Math.round(W / spec.aspect) : 390;
  const basis = camBasis(cam.az, cam.el);
  const scale = (Math.min(W, H) / 2 - 26) / radius * (cam.zoom || 1);
  const D = radius * 4;
  const proj = (p) => {
    const [x, y, d] = project3(p, basis, center);
    const f = cam.perspective ? D / Math.max(D * 0.2, D - d) : 1;
    return [W / 2 + x * scale * f, H / 2 - y * scale * f, d];
  };
  const eps = radius * 1e-3;
  const items = []; // { depth, svg }
  const labels = [];
  const push = (depth, svg) => items.push({ depth, svg });
  const strokeAttr = (pt) => ` stroke="${esc(pt.stroke)}" stroke-width="${n(pt.width)}"` + (pt.dash ? ` stroke-dasharray="${esc(dashOf(pt.dash, pt.width))}"` : '');
  const op = (pt) => (pt.opacity < 1 ? ` opacity="${n(pt.opacity)}"` : '');
  const labelOut = (key, P, text, lk, color, pos = 'ne') => {
    if (!hasText(text)) return;
    labels.push({ key, x: P[0] + (pos === 'c' ? 0 : 5), y: P[1] - (pos === 'c' ? 0 : 5), text: interpolate(text, scope, 2), pos, color: lk && lk.hl ? colorOf(lk.hl) : color, dim: lk && lk.dim });
  };

  // axes
  if (spec.axes) {
    const ax = typeof spec.axes === 'object' ? spec.axes : {};
    const L = ax.length || radius * 0.9;
    const O = proj([0, 0, 0]);
    [['x', [L, 0, 0]], ['y', [0, L, 0]], ['z', [0, 0, L]]].forEach(([k, e]) => {
      const T = proj(e);
      const neg = proj(e.map(c => -c * 0.35));
      push(Math.min(O[2], T[2]) - eps, `<path d="M ${n(neg[0])} ${n(neg[1])} L ${n(T[0])} ${n(T[1])}" stroke="#9AA0AE" stroke-width="1.2" fill="none"/>` + arrowHead([T[0], T[1]], [T[0] - O[0], T[1] - O[1]], '#9AA0AE', 7));
      const text = ax[k] !== undefined ? ax[k] : `$${k}$`;
      if (hasText(text)) labels.push({ key: 'ax:' + k, x: T[0] + (T[0] - O[0]) * 0.06, y: T[1] + (T[1] - O[1]) * 0.06, text, pos: 'c', cls: 'vz-axis' });
    });
  }

  els.forEach((el, i) => {
    if (!el || typeof el !== 'object') return;
    if (el.when !== undefined && !num(el.when, scope, 0)) return;
    const id = el.id != null ? String(el.id) : null;
    const lk = look(st, id);
    if (el.hidden === true && !(id && st.shown.has(id))) return;
    if (lk.hidden) return;
    const key = 'l:' + (id || '#' + i);
    const pt = paint(el, lk, { color: el.type === 'vector' ? 'accent' : 'primary', width: 2, fill: el.type === 'polygon' ? true : undefined });
    switch (el.type) {
      case 'point': {
        const p = C(el.at); if (!ok3(p)) return;
        const P = proj(p);
        const r = (typeof pt.size === 'number' ? pt.size : 4.2) + (pt.hl ? 1.5 : 0);
        push(P[2] + 2 * eps, `<circle data-id="${esc(id || '')}" cx="${n(P[0])}" cy="${n(P[1])}" r="${n(r)}" fill="${esc(pt.stroke)}" stroke="#fff" stroke-width="1"${op(pt)}/>`);
        labelOut(key, P, lk.label !== undefined ? lk.label : el.label, lk, el.color ? colorOf(el.color) : null, el.labelPos || 'ne');
        break;
      }
      case 'segment': case 'vector': {
        const a = C(el.type === 'vector' ? (el.from || [0, 0, 0]) : el.from), b = C(el.to);
        if (!ok3(a) || !ok3(b)) return;
        const A = proj(a), B = proj(b);
        const arrow = el.type === 'vector' || el.arrow;
        const hs = 8 + pt.width;
        const u = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(u[0], u[1]) || 1;
        const Be = arrow ? [B[0] - u[0] / L * hs * 0.7, B[1] - u[1] / L * hs * 0.7] : B;
        let g = `<path d="M ${n(A[0])} ${n(A[1])} L ${n(Be[0])} ${n(Be[1])}" fill="none" stroke-linecap="round"${strokeAttr(pt)}/>`;
        if (arrow && L > 2) g += arrowHead([B[0], B[1]], u, pt.stroke, hs);
        push((A[2] + B[2]) / 2 + eps, `<g${op(pt)}>${g}</g>`);
        const T = el.type === 'vector' ? B : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        labelOut(key, T, lk.label !== undefined ? lk.label : el.label, lk, el.color ? colorOf(el.color) : null);
        break;
      }
      case 'polygon': {
        const P = (el.points || []).map(C).filter(ok3).map(proj);
        if (P.length < 3) return;
        const depth = P.reduce((s, q) => s + q[2], 0) / P.length;
        push(depth, `<path d="${polyPath(P, true)}" fill="${esc(pt.fill)}" stroke-linejoin="round"${strokeAttr(pt)}${op(pt)}/>`);
        const cx = P.reduce((s, q) => s + q[0], 0) / P.length, cy = P.reduce((s, q) => s + q[1], 0) / P.length;
        labelOut(key, [cx, cy], lk.label !== undefined ? lk.label : el.label, lk, null, 'c');
        break;
      }
      case 'polyhedron': {
        const raw = (el.points || []).map(p => (Array.isArray(p) ? p.map(c => num(c, scope)) : [NaN, NaN, NaN]));
        const hkey = JSON.stringify(raw);
        cache.hulls = cache.hulls || new Map();
        let Hh = cache.hulls.get(hkey);
        if (Hh === undefined) { Hh = hull3d(raw); if (cache.hulls.size > 50) cache.hulls.clear(); cache.hulls.set(hkey, Hh); }
        if (!Hh) return;
        const names = Array.isArray(el.names) && el.names.length === raw.length ? el.names.map(String) : raw.map((_, k) => String(k + 1));
        const PP = raw.map(proj);
        const pc = [0, 1, 2].map(k => Hh.vertices.reduce((s, v) => s + raw[v][k], 0) / Hh.vertices.length);
        const cd = proj(pc)[2];
        let Rp = 0; for (const v of Hh.vertices) Rp = Math.max(Rp, len3(sub3(raw[v], pc)));
        const facing = Hh.normals.map(nn => dot3(nn, basis.c) > 1e-9);
        const baseFill = el.fill === undefined ? (el.color || 'primary') : el.fill;
        // faces
        Hh.faces.forEach((f, fi) => {
          const fid = `${id}.${f.slice().sort((a, b) => a - b).map(k => names[k]).join('-')}`;
          const lf = look(st, fid, [id]);
          if (lf.hidden) return;
          const front = facing[fi];
          const P = f.map(k => PP[k]);
          const depth = P.reduce((s, q) => s + q[2], 0) / P.length - (front ? 0 : 2 * Rp);
          const hlc = (lf.style && lf.style.color) || lf.hl;
          let fill;
          if (baseFill === false || baseFill === 'none') fill = 'none';
          else if (hlc) fill = tint(hlc, front ? 0.38 : 0.22);
          else {
            const shade = Math.abs(dot3(Hh.normals[fi], basis.c));
            fill = tint(lighten(colorOf(baseFill === true ? 'primary' : baseFill), 0.15 - 0.15 * shade), front ? 0.12 + 0.1 * shade : 0.05);
          }
          const o = lf.dim ? 0.18 : (typeof el.opacity === 'number' ? el.opacity : 1);
          push(depth, `<path data-id="${esc(fid)}" d="${polyPath(P, true)}" fill="${esc(fill)}" stroke="none"${o < 1 ? ` opacity="${n(o)}"` : ''}/>`);
          if (hlc && !lf.dim) { // outline a highlighted face (dashed when it faces away)
            push(depth + 3 * eps, `<path d="${polyPath(P, true)}" fill="none" stroke="${esc(colorOf(hlc))}" stroke-width="${front ? 3 : 2}" stroke-linejoin="round"${front ? '' : ' stroke-dasharray="5,4"'}/>`);
          }
        });
        // edges
        const faceOfEdge = new Map();
        Hh.faces.forEach((f, fi) => f.forEach((a, k) => {
          const b = f[(k + 1) % f.length];
          const kk = a < b ? a + ',' + b : b + ',' + a;
          if (!faceOfEdge.has(kk)) faceOfEdge.set(kk, []);
          faceOfEdge.get(kk).push(fi);
        }));
        for (const [a, b] of Hh.edges) {
          const eid = `${id}.${names[a]}-${names[b]}`;
          const le = look(st, eid, [id]);
          if (le.hidden) continue;
          const fs = faceOfEdge.get(a + ',' + b) || [];
          const visible = fs.some(fi => facing[fi]);
          const pe = paint(el, le, { color: 'primary', width: 2 });
          const A = PP[a], B = PP[b];
          const back = !visible;
          const w = back ? Math.max(1, pe.width * 0.6) : pe.width;
          const dash = back ? '4,3.5' : (pe.dash ? dashOf(pe.dash, w) : '');
          const color = back && !pe.hl ? '#8A90A3' : pe.stroke;
          const depth = (A[2] + B[2]) / 2 - (back ? 2 * Rp : 0) + eps;
          const o = pe.opacity * (back && !pe.hl ? 0.85 : 1);
          push(depth, `<path data-id="${esc(eid)}" d="M ${n(A[0])} ${n(A[1])} L ${n(B[0])} ${n(B[1])}" stroke="${esc(color)}" stroke-width="${n(w)}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''} fill="none"${o < 1 ? ` opacity="${n(o)}"` : ''}/>`);
        }
        // vertices
        const showV = el.vertices !== false;
        const onFront = new Set();
        Hh.faces.forEach((f, fi) => { if (facing[fi]) f.forEach(k => onFront.add(k)); });
        const P2 = proj(pc);
        Hh.vertices.forEach((k) => {
          const vid = `${id}.${names[k]}`;
          const lv = look(st, vid, [id]);
          if (lv.hidden) return;
          const front = onFront.has(k);
          const pv = paint({ color: el.color }, lv, { color: 'primary' });
          const P = PP[k];
          if (showV || pv.hl) {
            const r = (pv.hl ? 5 : 3.2);
            push(P[2] - (front ? 0 : 2 * Rp) + 2 * eps, `<circle data-id="${esc(vid)}" cx="${n(P[0])}" cy="${n(P[1])}" r="${r}" fill="${esc(front || pv.hl ? pv.stroke : '#B7BCC4')}"${pv.opacity < 1 ? ` opacity="${n(pv.opacity)}"` : ''}/>`);
          }
          let text = lv.label;
          if (text === undefined) text = Array.isArray(el.labels) ? el.labels[k] : (el.labels ? (Array.isArray(el.names) ? `$${names[k]}$` : names[k]) : null);
          if (hasText(text)) {
            const dx = P[0] - P2[0], dy = P[1] - P2[1], L = Math.hypot(dx, dy) || 1;
            labels.push({ key: 'l:' + vid, x: P[0] + dx / L * 11, y: P[1] + dy / L * 11, text, pos: 'c', color: pv.hl ? colorOf(pv.hl) : null, dim: lv.dim || !front, cls: front ? '' : 'vz-back' });
          }
        });
        break;
      }
      case 'curve': {
        if (Array.isArray(el.points)) {
          const P = el.points.map(C).filter(ok3).map(proj);
          if (P.length < 2) return;
          const depth = P.reduce((s, q) => s + q[2], 0) / P.length;
          let g = `<path d="${smoothPath(P, !!el.closed)}" fill="none" stroke-linecap="round"${strokeAttr(pt)}/>`;
          if (el.arrow) { const k = Math.floor((P.length - 1) / 2); const a = P[k], b = P[k + 1]; g += arrowHead([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [b[0] - a[0], b[1] - a[1]], pt.stroke, 9); }
          push(depth, `<g${op(pt)}>${g}</g>`);
          const m = P[Math.floor(P.length / 2)];
          labelOut(key, m, lk.label !== undefined ? lk.label : el.label, lk, el.color ? colorOf(el.color) : null);
        } else {
          const S = sampleCurve(el, scope).map(p => (ok3(p) ? proj(p) : null));
          const chunk = 6;
          for (let k = 0; k < S.length - 1; k += chunk) {
            const seg = S.slice(k, k + chunk + 1).filter(Boolean);
            if (seg.length < 2) continue;
            const depth = seg.reduce((s, q) => s + q[2], 0) / seg.length;
            push(depth, `<path d="${polyPath(seg, false)}" fill="none" stroke-linecap="round" stroke-linejoin="round"${strokeAttr(pt)}${op(pt)}/>`);
          }
          const mid = Math.floor(S.length / 2);
          if (el.arrow && S[mid] && S[mid + 1]) push(S[mid][2] + eps, arrowHead([S[mid + 1][0], S[mid + 1][1]], [S[mid + 1][0] - S[mid][0], S[mid + 1][1] - S[mid][1]], pt.stroke, 9));
          const last = S.filter(Boolean).pop();
          if (last) labelOut(key, last, lk.label !== undefined ? lk.label : el.label, lk, el.color ? colorOf(el.color) : null);
        }
        break;
      }
      case 'surface': {
        const [nu, nv] = Array.isArray(el.grid) ? el.grid : [22, 22];
        const G = sampleSurface(el, scope, nu, nv);
        const base = colorOf(lk.hl || el.color || 'blue');
        const alpha = typeof el.opacity === 'number' ? el.opacity : 0.88;
        for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
          const q = [G[a][b], G[a + 1][b], G[a + 1][b + 1], G[a][b + 1]];
          if (!q.every(ok3)) continue;
          const nn = cross3(sub3(q[2], q[0]), sub3(q[3], q[1]));
          const L = len3(nn) || 1;
          const shade = Math.abs(dot3(nn, basis.c)) / L;
          const fill = lighten(base, 0.72 - 0.5 * shade);
          const P = q.map(proj);
          const depth = P.reduce((s, x) => s + x[2], 0) / 4;
          const o = lk.dim ? 0.15 : alpha;
          push(depth, `<path d="${polyPath(P, true)}" fill="${fill}" fill-opacity="${n(o)}" stroke="${el.mesh === false ? fill : lighten(base, 0.35)}" stroke-width="${el.mesh === false ? 0.6 : 0.5}" stroke-opacity="${n(o)}"/>`);
        }
        if (hasText(lk.label !== undefined ? lk.label : el.label)) {
          const m = G[Math.floor(nu / 2)][nv];
          if (ok3(m)) labelOut(key, proj(m), lk.label !== undefined ? lk.label : el.label, lk, null);
        }
        break;
      }
      case 'label': {
        const p = C(el.at); if (!ok3(p)) return;
        const P = proj(p);
        const text = lk.label !== undefined ? lk.label : el.text;
        if (hasText(text)) labels.push({ key, x: P[0], y: P[1], text: interpolate(text, scope, 2), pos: el.labelPos || 'c', color: lk.hl ? colorOf(lk.hl) : (el.color ? colorOf(el.color) : null), dim: lk.dim });
        break;
      }
    }
  });
  items.sort((a, b) => a.depth - b.depth);
  return { W, H, svg: items.map(x => x.svg).join(''), labels, camera: cam };
}
