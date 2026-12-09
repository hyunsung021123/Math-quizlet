// app/viz/geom.js — pure math for the viz engine (no DOM; importable in Node and by shared/viz-spec.js).
//
//   RNG:      seedOf, makeRng (mulberry32)
//   2D:       convexHull2, clipPolygonHalfplane, clipSegmentToRect, lineInRect, polygonArea, centroid, niceStep, smoothPath
//   3D:       hull3d (faces merged into polygons, outward CCW), camera (az/el basis), project3
//   graphs:   GENERATORS / namedGraph(name, args, rng), layoutGraph(...), isBipartite, twoColor

/* ===================== RNG ===================== */
export function seedOf(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return (Math.floor(seed) | 0) >>> 0;
  const s = String(seed == null ? '1' : seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
export function makeRng(seed) {
  let a = seedOf(seed) ^ 0x2545F491;
  const random = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    random,
    range: (lo, hi) => lo + (hi - lo) * random(),
    int: (lo, hi) => lo + Math.floor(random() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(random() * arr.length)],
    shuffle: (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
  };
}

/* ===================== 2D ===================== */
function cross2(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }

// Andrew monotone chain; returns indices into pts, CCW, collinear boundary points dropped.
export function convexHull2(points) {
  const idx = points.map((p, i) => i).filter(i => Number.isFinite(points[i][0]) && Number.isFinite(points[i][1]));
  idx.sort((i, j) => points[i][0] - points[j][0] || points[i][1] - points[j][1]);
  const uniq = [];
  for (const i of idx) {
    const last = uniq[uniq.length - 1];
    if (last == null || points[last][0] !== points[i][0] || points[last][1] !== points[i][1]) uniq.push(i);
  }
  if (uniq.length < 3) return uniq;
  const lower = [], upper = [];
  for (const i of uniq) {
    while (lower.length >= 2 && cross2(points[lower[lower.length - 2]], points[lower[lower.length - 1]], points[i]) <= 1e-12) lower.pop();
    lower.push(i);
  }
  for (let k = uniq.length - 1; k >= 0; k--) {
    const i = uniq[k];
    while (upper.length >= 2 && cross2(points[upper[upper.length - 2]], points[upper[upper.length - 1]], points[i]) <= 1e-12) upper.pop();
    upper.push(i);
  }
  lower.pop(); upper.pop();
  return lower.concat(upper);
}

export function polygonArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}
export function centroid(poly) {
  if (!poly.length) return [0, 0];
  const A = polygonArea(poly);
  if (Math.abs(A) < 1e-12) {
    let x = 0, y = 0;
    for (const p of poly) { x += p[0]; y += p[1]; }
    return [x / poly.length, y / poly.length];
  }
  let cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], f = p[0] * q[1] - q[0] * p[1];
    cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f;
  }
  return [cx / (6 * A), cy / (6 * A)];
}

// Keep the part of polygon with a*x + b*y <= c (Sutherland–Hodgman, one plane).
export function clipPolygonHalfplane(poly, a, b, c) {
  const out = [];
  const f = (p) => a * p[0] + b * p[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i], Q = poly[(i + 1) % poly.length];
    const fp = f(P), fq = f(Q);
    if (fp <= 1e-12) out.push(P);
    if ((fp < -1e-12 && fq > 1e-12) || (fp > 1e-12 && fq < -1e-12)) {
      const t = fp / (fp - fq);
      out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
    }
  }
  return out;
}

export function rectPoly(r) { return [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]; }

// Liang–Barsky: clip segment p→q (parameter range [t0,t1], use -Inf/Inf for lines) to rect {x0,x1,y0,y1}.
export function clipParam(p, d, rect, t0 = 0, t1 = 1) {
  const P = [-d[0], d[0], -d[1], d[1]];
  const Q = [p[0] - rect.x0, rect.x1 - p[0], p[1] - rect.y0, rect.y1 - p[1]];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(P[i]) < 1e-15) { if (Q[i] < 0) return null; continue; }
    const r = Q[i] / P[i];
    if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
    else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [t0, t1];
}
export function clipSegmentToRect(p, q, rect) {
  const d = [q[0] - p[0], q[1] - p[1]];
  const r = clipParam(p, d, rect, 0, 1);
  if (!r) return null;
  return [[p[0] + r[0] * d[0], p[1] + r[0] * d[1]], [p[0] + r[1] * d[0], p[1] + r[1] * d[1]]];
}
// infinite line through p with direction d (or ray if rayOnly) clipped to rect
export function lineInRect(p, d, rect, rayOnly = false) {
  if (Math.hypot(d[0], d[1]) < 1e-15) return null;
  const r = clipParam(p, d, rect, rayOnly ? 0 : -1e12, 1e12);
  if (!r) return null;
  return [[p[0] + r[0] * d[0], p[1] + r[0] * d[1]], [p[0] + r[1] * d[0], p[1] + r[1] * d[1]]];
}

export function niceStep(range, target = 8) {
  if (!(range > 0)) return 1;
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / mag;
  const nf = f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10;
  return nf * mag;
}

function r1(v) { const r = Math.round(v * 10) / 10; return Object.is(r, -0) ? 0 : r; }
// smooth curve through pixel points (Catmull–Rom → cubic Bézier), SVG path data
export function smoothPath(p, closed = false) {
  const N = p.length;
  if (N < 2) return '';
  if (N === 2) return `M ${r1(p[0][0])} ${r1(p[0][1])} L ${r1(p[1][0])} ${r1(p[1][1])}`;
  const P = (i) => (closed ? p[((i % N) + N) % N] : p[Math.max(0, Math.min(N - 1, i))]);
  const d = [`M ${r1(p[0][0])} ${r1(p[0][1])}`];
  const last = closed ? N : N - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d.push(`C ${r1(c1[0])} ${r1(c1[1])}, ${r1(c2[0])} ${r1(c2[1])}, ${r1(p2[0])} ${r1(p2[1])}`);
  }
  if (closed) d.push('Z');
  return d.join(' ');
}
export function polyPath(p, closed = false) {
  if (!p.length) return '';
  return 'M ' + p.map(q => `${r1(q[0])} ${r1(q[1])}`).join(' L ') + (closed ? ' Z' : '');
}

/* ===================== 3D ===================== */
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
export { sub3, dot3, cross3, len3 };

// 3D convex hull. Returns null if fewer than 4 points or all coplanar.
// { faces: [[i,…]] (outward CCW, coplanar triangles merged), normals: [[x,y,z]], edges: [[i,j]] (i<j), vertices: [i…] }
export function hull3d(input) {
  const P = input.map(p => [Number(p[0]), Number(p[1]), Number(p[2] || 0)]);
  const n = P.length;
  if (n < 4 || P.some(p => !p.every(Number.isFinite))) return null;
  let scale = 0;
  for (const p of P) for (const c of p) scale = Math.max(scale, Math.abs(c));
  const eps = 1e-9 * (scale || 1);

  // initial tetrahedron
  let i0 = 0;
  for (let i = 1; i < n; i++) if (P[i][0] < P[i0][0] || (P[i][0] === P[i0][0] && (P[i][1] < P[i0][1] || (P[i][1] === P[i0][1] && P[i][2] < P[i0][2])))) i0 = i;
  let i1 = -1, best = eps;
  for (let i = 0; i < n; i++) { const d = len3(sub3(P[i], P[i0])); if (d > best) { best = d; i1 = i; } }
  if (i1 < 0) return null;
  const dir = sub3(P[i1], P[i0]);
  let i2 = -1; best = eps * len3(dir);
  for (let i = 0; i < n; i++) { const d = len3(cross3(sub3(P[i], P[i0]), dir)); if (d > best) { best = d; i2 = i; } }
  if (i2 < 0) return null;
  const nrm = cross3(dir, sub3(P[i2], P[i0]));
  const nl = len3(nrm);
  let i3 = -1; best = eps;
  for (let i = 0; i < n; i++) { const d = Math.abs(dot3(nrm, sub3(P[i], P[i0]))) / nl; if (d > best) { best = d; i3 = i; } }
  if (i3 < 0) return null;

  const faces = [];
  const edgeFace = new Map();
  const ek = (a, b) => a + ',' + b;
  function addFace(a, b, c) {
    const nn = cross3(sub3(P[b], P[a]), sub3(P[c], P[a]));
    const L = len3(nn) || 1;
    const f = { v: [a, b, c], n: [nn[0] / L, nn[1] / L, nn[2] / L], alive: true };
    f.d = dot3(f.n, P[a]);
    faces.push(f);
    const fi = faces.length - 1;
    edgeFace.set(ek(a, b), fi); edgeFace.set(ek(b, c), fi); edgeFace.set(ek(c, a), fi);
    return fi;
  }
  const tet = [i0, i1, i2, i3];
  const cen = [0, 1, 2].map(k => tet.reduce((s, i) => s + P[i][k], 0) / 4);
  for (const [a, b, c] of [[i0, i1, i2], [i0, i1, i3], [i0, i2, i3], [i1, i2, i3]]) {
    const nn = cross3(sub3(P[b], P[a]), sub3(P[c], P[a]));
    if (dot3(nn, sub3(cen, P[a])) > 0) addFace(a, c, b); else addFace(a, b, c);
  }
  const used = new Set(tet);
  for (let i = 0; i < n; i++) {
    if (used.has(i)) continue;
    const p = P[i];
    const vis = [];
    for (let f = 0; f < faces.length; f++) if (faces[f].alive && dot3(faces[f].n, p) - faces[f].d > eps) vis.push(f);
    if (!vis.length) continue;
    const visSet = new Set(vis);
    const horizon = [];
    for (const f of vis) {
      const [a, b, c] = faces[f].v;
      for (const [x, y] of [[a, b], [b, c], [c, a]]) {
        const tw = edgeFace.get(ek(y, x));
        if (tw == null || !visSet.has(tw)) horizon.push([x, y]);
      }
    }
    for (const f of vis) {
      faces[f].alive = false;
      const [a, b, c] = faces[f].v;
      for (const [x, y] of [[a, b], [b, c], [c, a]]) if (edgeFace.get(ek(x, y)) === f) edgeFace.delete(ek(x, y));
    }
    for (const [x, y] of horizon) addFace(x, y, i);
  }
  const tri = faces.filter(f => f.alive);

  // merge coplanar adjacent triangles
  const parent = tri.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const triOfEdge = new Map();
  tri.forEach((f, ti) => { const [a, b, c] = f.v; for (const [x, y] of [[a, b], [b, c], [c, a]]) triOfEdge.set(ek(x, y), ti); });
  tri.forEach((f, ti) => {
    const [a, b, c] = f.v;
    for (const [x, y] of [[a, b], [b, c], [c, a]]) {
      const tj = triOfEdge.get(ek(y, x));
      if (tj == null) continue;
      const g = tri[tj];
      if (dot3(f.n, g.n) > 1 - 1e-9 && Math.abs(f.d - g.d) < 1e-7 * (scale || 1)) {
        const ra = find(ti), rb = find(tj);
        if (ra !== rb) parent[ra] = rb;
      }
    }
  });
  const groups = new Map();
  tri.forEach((f, ti) => { const r = find(ti); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(ti); });
  const outFaces = [], normals = [];
  for (const [, members] of groups) {
    const dirEdges = new Set();
    for (const ti of members) { const [a, b, c] = tri[ti].v; dirEdges.add(ek(a, b)); dirEdges.add(ek(b, c)); dirEdges.add(ek(c, a)); }
    const next = new Map();
    let ok = true;
    for (const e of dirEdges) {
      const [a, b] = e.split(',').map(Number);
      if (dirEdges.has(ek(b, a))) continue;
      if (next.has(a)) { ok = false; break; }
      next.set(a, b);
    }
    let poly = null;
    if (ok && next.size >= 3) {
      const start = Math.min(...next.keys());
      poly = [start];
      let cur = next.get(start), guard = 0;
      while (cur !== start && cur != null && guard++ < next.size + 2) { poly.push(cur); cur = next.get(cur); }
      if (cur !== start || poly.length !== next.size) poly = null;
    }
    if (poly) { outFaces.push(poly); normals.push(tri[members[0]].n); }
    else for (const ti of members) { outFaces.push(tri[ti].v.slice()); normals.push(tri[ti].n); }
  }
  // stable order: by smallest vertex index sequence
  const order = outFaces.map((f, i) => i).sort((x, y) => {
    const a = outFaces[x].slice().sort((p, q) => p - q), b = outFaces[y].slice().sort((p, q) => p - q);
    for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return a[k] - b[k];
    return a.length - b.length;
  });
  const F = order.map(i => outFaces[i]), N = order.map(i => normals[i]);
  const es = new Map();
  for (const f of F) for (let k = 0; k < f.length; k++) {
    const a = f[k], b = f[(k + 1) % f.length];
    const key = a < b ? a + ',' + b : b + ',' + a;
    es.set(key, [Math.min(a, b), Math.max(a, b)]);
  }
  const edges = [...es.values()].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const vertices = [...new Set(F.flat())].sort((a, b) => a - b);
  return { faces: F, normals: N, edges, vertices };
}

// camera basis: az, el in degrees. z is up. right r, up u, toward-camera c.
export function camera(az, el) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  const c = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
  const r = [-Math.sin(a), Math.cos(a), 0];
  const u = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)];
  return { r, u, c };
}
// project world point → [sx, sy (up), depth (toward camera = larger)]
export function project3(p, cam, center = [0, 0, 0]) {
  const q = [p[0] - center[0], p[1] - center[1], p[2] - center[2]];
  return [dot3(q, cam.r), dot3(q, cam.u), dot3(q, cam.c)];
}

/* ===================== graphs ===================== */
// Generated vertex ids are strings; numbering is 1-based (math convention).
const range1 = (k) => Array.from({ length: k }, (_, i) => String(i + 1));
function circlePos(k, r = 1, start = Math.PI / 2) {
  return Array.from({ length: k }, (_, i) => [r * Math.cos(start - 2 * Math.PI * i / k), r * Math.sin(start - 2 * Math.PI * i / k)]);
}
const clampInt = (v, lo, hi, d) => {
  const x = Math.round(Number(v));
  return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d;
};

// name → { args: {argName: [min, max, default]}, build(args, rng) → { vertices:[{id,at?}], edges:[[u,v]], layout } }
export const GENERATORS = {
  complete: { args: { n: [1, 30, 5] }, build: ({ n }) => {
    const V = range1(n), pos = circlePos(n);
    const E = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) E.push([V[i], V[j]]);
    return { vertices: V.map((id, i) => ({ id, at: pos[i] })), edges: E, layout: 'given' };
  } },
  complete_bipartite: { args: { m: [1, 20, 3], n: [1, 20, 3] }, build: ({ m, n }) => {
    const A = range1(m).map(x => 'a' + x), B = range1(n).map(x => 'b' + x);
    const E = [];
    for (const a of A) for (const b of B) E.push([a, b]);
    return { vertices: [...A, ...B].map(id => ({ id })), edges: E, layout: 'bipartite', parts: [A, B] };
  } },
  cycle: { args: { n: [3, 60, 6] }, build: ({ n }) => {
    const V = range1(n), pos = circlePos(n);
    return { vertices: V.map((id, i) => ({ id, at: pos[i] })), edges: V.map((v, i) => [v, V[(i + 1) % n]]), layout: 'given' };
  } },
  path: { args: { n: [1, 60, 5] }, build: ({ n }) => {
    const V = range1(n);
    return { vertices: V.map((id, i) => ({ id, at: [i, 0] })), edges: V.slice(1).map((v, i) => [V[i], v]), layout: 'given' };
  } },
  star: { args: { n: [1, 40, 5] }, build: ({ n }) => {
    const V = range1(n), pos = circlePos(n);
    return { vertices: [{ id: '0', at: [0, 0] }, ...V.map((id, i) => ({ id, at: pos[i] }))], edges: V.map(v => ['0', v]), layout: 'given' };
  } },
  wheel: { args: { n: [3, 40, 6] }, build: ({ n }) => {
    const V = range1(n), pos = circlePos(n);
    const E = V.map((v, i) => [v, V[(i + 1) % n]]);
    for (const v of V) E.push(['0', v]);
    return { vertices: [{ id: '0', at: [0, 0] }, ...V.map((id, i) => ({ id, at: pos[i] }))], edges: E, layout: 'given' };
  } },
  petersen: { args: {}, build: () => {
    const outer = circlePos(5, 1), inner = circlePos(5, 0.45);
    const V = [];
    for (let i = 0; i < 5; i++) V.push({ id: String(i + 1), at: outer[i] });
    for (let i = 0; i < 5; i++) V.push({ id: String(i + 6), at: inner[i] });
    const E = [];
    for (let i = 0; i < 5; i++) E.push([String(i + 1), String(((i + 1) % 5) + 1)]);
    for (let i = 0; i < 5; i++) E.push([String(i + 1), String(i + 6)]);
    for (let i = 0; i < 5; i++) E.push([String(i + 6), String(((i + 2) % 5) + 6)]);
    return { vertices: V, edges: E, layout: 'given' };
  } },
  hypercube: { args: { d: [1, 6, 3] }, build: ({ d }) => {
    const dirs = d <= 3
      ? [[1, 0], [0, 1], [0.42, 0.3]].slice(0, d)
      : Array.from({ length: d }, (_, k) => {
        const a = Math.PI * (k / d) + 0.25; const L = 1 + 0.9 * k / d;
        return [L * Math.cos(a), L * Math.sin(a)];
      });
    const V = [], E = [];
    for (let m = 0; m < (1 << d); m++) {
      let bits = '';
      let x = 0, y = 0;
      for (let k = 0; k < d; k++) {
        const b = (m >> (d - 1 - k)) & 1;
        bits += b;
        if (b) { x += dirs[d - 1 - k][0]; y += dirs[d - 1 - k][1]; }
      }
      V.push({ id: bits, at: [x, y] });
    }
    for (let m = 0; m < (1 << d); m++) for (let k = 0; k < d; k++) {
      const m2 = m ^ (1 << k);
      if (m2 > m) E.push([V[m].id, V[m2].id]);
    }
    return { vertices: V, edges: E, layout: 'given' };
  } },
  grid: { args: { rows: [1, 20, 3], cols: [1, 20, 4] }, build: ({ rows, cols }) => {
    const id = (r, c) => `${r}.${c}`;
    const V = [], E = [];
    for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) {
      V.push({ id: id(r, c), at: [c - 1, -(r - 1)] });
      if (c < cols) E.push([id(r, c), id(r, c + 1)]);
      if (r < rows) E.push([id(r, c), id(r + 1, c)]);
    }
    return { vertices: V, edges: E, layout: 'given' };
  } },
  gnp: { args: { n: [1, 40, 8], p: [0, 1, 0.3] }, random: true, build: ({ n, p }, rng) => {
    const V = range1(n), E = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (rng.random() < p) E.push([V[i], V[j]]);
    return { vertices: V.map(id => ({ id })), edges: E, layout: 'force' };
  } },
  random_tree: { args: { n: [1, 60, 8] }, random: true, build: ({ n }, rng) => {
    const V = range1(n);
    if (n === 1) return { vertices: [{ id: '1' }], edges: [], layout: 'tree' };
    if (n === 2) return { vertices: V.map(id => ({ id })), edges: [['1', '2']], layout: 'tree' };
    const pr = Array.from({ length: n - 2 }, () => rng.int(0, n - 1));
    const deg = new Array(n).fill(1);
    for (const x of pr) deg[x]++;
    const E = [];
    for (const x of pr) {
      let leaf = 0;
      while (deg[leaf] !== 1) leaf++;
      E.push([V[Math.min(leaf, x)], V[Math.max(leaf, x)]]);
      deg[leaf]--; deg[x]--;
    }
    const rest = []; for (let i = 0; i < n; i++) if (deg[i] === 1) rest.push(i);
    E.push([V[rest[0]], V[rest[1]]]);
    return { vertices: V.map(id => ({ id })), edges: E, layout: 'tree' };
  } },
  random_bipartite: { args: { m: [1, 20, 4], n: [1, 20, 4], p: [0, 1, 0.5] }, random: true, build: ({ m, n, p }, rng) => {
    const A = range1(m).map(x => 'a' + x), B = range1(n).map(x => 'b' + x);
    const E = [];
    for (const a of A) for (const b of B) if (rng.random() < p) E.push([a, b]);
    return { vertices: [...A, ...B].map(id => ({ id })), edges: E, layout: 'bipartite', parts: [A, B] };
  } },
};
export const GENERATOR_NAMES = Object.freeze(Object.keys(GENERATORS));

// args: raw numbers (already evaluated). Out-of-range values are clamped.
export function namedGraph(name, args = {}, seed = 1) {
  const g = GENERATORS[name];
  if (!g) return null;
  const a = {};
  for (const [k, [lo, hi, d]] of Object.entries(g.args)) {
    const v = args[k];
    a[k] = k === 'p' ? (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : d) : clampInt(v, lo, hi, d);
  }
  const out = g.build(a, makeRng(seed));
  out.name = name;
  return out;
}

export function adjacency(ids, edges) {
  const adj = new Map(ids.map(id => [id, []]));
  for (const [u, v] of edges) {
    if (!adj.has(u) || !adj.has(v) || u === v) continue;
    adj.get(u).push(v); adj.get(v).push(u);
  }
  return adj;
}
// BFS 2-colouring; returns Map id→0/1 or null if some component has an odd cycle
export function twoColor(ids, edges) {
  const adj = adjacency(ids, edges);
  const col = new Map();
  for (const s of ids) {
    if (col.has(s)) continue;
    col.set(s, 0);
    const q = [s];
    while (q.length) {
      const u = q.shift();
      for (const v of adj.get(u)) {
        if (!col.has(v)) { col.set(v, 1 - col.get(u)); q.push(v); }
        else if (col.get(v) === col.get(u)) return null;
      }
    }
  }
  return col;
}
export function isBipartite(ids, edges) { return twoColor(ids, edges) != null; }

function components(ids, adj) {
  const seen = new Set(), comps = [];
  for (const s of ids) {
    if (seen.has(s)) continue;
    const comp = [s]; seen.add(s);
    for (let i = 0; i < comp.length; i++) for (const v of adj.get(comp[i])) if (!seen.has(v)) { seen.add(v); comp.push(v); }
    comps.push(comp);
  }
  return comps;
}

function orient(pos, direction) {
  // pos computed as (index-in-layer, layer) with layer increasing "downward"; map to y-up coordinates
  const out = new Map();
  for (const [id, [i, l]] of pos) {
    let p;
    switch (direction) {
      case 'BT': p = [i, l]; break;
      case 'LR': p = [l, -i]; break;
      case 'RL': p = [-l, -i]; break;
      default: p = [i, -l]; // TB
    }
    out.set(id, p);
  }
  return out;
}

function barycenterOrder(layers, adj, sweeps = 6) {
  const L = layers.map(l => l.slice());
  const posOf = new Map();
  const reindex = () => L.forEach(l => l.forEach((id, i) => posOf.set(id, i)));
  reindex();
  for (let s = 0; s < sweeps; s++) {
    const down = s % 2 === 0;
    const order = down ? L.map((_, i) => i).slice(1) : L.map((_, i) => i).reverse().slice(1);
    for (const li of order) {
      const ref = down ? li - 1 : li + 1;
      const refSet = new Set(L[ref]);
      const bc = new Map();
      L[li].forEach((id, i) => {
        const nb = adj.get(id).filter(v => refSet.has(v));
        bc.set(id, nb.length ? nb.reduce((a, v) => a + posOf.get(v), 0) / nb.length : i);
      });
      L[li] = L[li].map((id, i) => [id, bc.get(id), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
      L[li].forEach((id, i) => posOf.set(id, i));
    }
  }
  return L;
}

function layeredPos(layers) {
  const pos = new Map();
  layers.forEach((l, li) => l.forEach((id, i) => pos.set(id, [i - (l.length - 1) / 2, li])));
  return pos;
}

/*
 * layoutGraph(ids, edges, opts) → Map id → [x, y] (math coordinates, y up; arbitrary scale)
 * opts: { layout, fixed: Map id→[x,y], parts, layers, root, direction, cols, seed, directed, iterations }
 */
export function layoutGraph(ids, edges, opts = {}) {
  const fixed = opts.fixed || new Map();
  const adj = adjacency(ids, edges);
  let layout = opts.layout || 'auto';
  if (layout === 'auto') {
    if (ids.length && ids.every(id => fixed.has(id))) layout = 'given';
    else if (fixed.size) layout = 'force';
    else {
      const m = new Set(edges.filter(([u, v]) => u !== v).map(([u, v]) => (u < v ? u + '\u0001' + v : v + '\u0001' + u))).size;
      const comps = components(ids, adj);
      if (ids.length > 1 && comps.length === 1 && m === ids.length - 1) layout = 'tree';
      else layout = 'force';
    }
  }
  const n = ids.length;
  if (layout === 'given') {
    const out = new Map();
    const fallback = circlePos(Math.max(1, n));
    ids.forEach((id, i) => out.set(id, fixed.get(id) || fallback[i]));
    return out;
  }
  if (layout === 'circle') {
    const pos = circlePos(Math.max(1, n));
    return new Map(ids.map((id, i) => [id, n === 1 ? [0, 0] : pos[i]]));
  }
  if (layout === 'grid') {
    const cols = Math.max(1, Math.round(opts.cols || Math.ceil(Math.sqrt(n))));
    return new Map(ids.map((id, i) => [id, [i % cols, -Math.floor(i / cols)]]));
  }
  if (layout === 'bipartite') {
    let parts = opts.parts;
    let keepOrder = !!parts;
    if (!parts) {
      const col = twoColor(ids, edges);
      if (!col) return layoutGraph(ids, edges, Object.assign({}, opts, { layout: 'force' }));
      parts = [ids.filter(id => col.get(id) === 0), ids.filter(id => col.get(id) === 1)];
    }
    const inParts = new Set(parts.flat());
    const extra = ids.filter(id => !inParts.has(id));
    let layers = [parts[0].filter(id => adj.has(id)), parts[1].filter(id => adj.has(id)).concat(extra)];
    if (!keepOrder) layers = barycenterOrder(layers, adj);
    const pos = layeredPos(layers);
    for (const [id, p] of pos) pos.set(id, [p[0], p[1] * Math.max(1.6, Math.max(layers[0].length, layers[1].length) * 0.45)]);
    return orient(pos, opts.direction || 'LR');
  }
  if (layout === 'layered' || layout === 'tree') {
    let layers = opts.layers;
    let keepOrder = !!layers;
    if (!layers) {
      const depth = new Map();
      if (layout === 'layered' && opts.directed) {
        // longest-path layering of a DAG (cycles broken by visitation order)
        const out = new Map(ids.map(id => [id, []])), indeg = new Map(ids.map(id => [id, 0]));
        for (const [u, v] of edges) if (u !== v && out.has(u) && out.has(v)) { out.get(u).push(v); indeg.set(v, indeg.get(v) + 1); }
        const q = ids.filter(id => indeg.get(id) === 0);
        for (const id of q) depth.set(id, 0);
        const deg = new Map(indeg);
        for (let i = 0; i < q.length; i++) {
          const u = q[i];
          for (const v of out.get(u)) {
            depth.set(v, Math.max(depth.get(v) || 0, depth.get(u) + 1));
            deg.set(v, deg.get(v) - 1);
            if (deg.get(v) === 0) q.push(v);
          }
        }
        for (const id of ids) if (!depth.has(id)) depth.set(id, 0);
      } else {
        const roots = [];
        if (opts.root != null && adj.has(String(opts.root))) roots.push(String(opts.root));
        for (const id of ids) roots.push(id);
        for (const r of roots) {
          if (depth.has(r)) continue;
          depth.set(r, 0);
          const q = [r];
          for (let i = 0; i < q.length; i++) for (const v of adj.get(q[i])) if (!depth.has(v)) { depth.set(v, depth.get(q[i]) + 1); q.push(v); }
        }
      }
      if (layout === 'tree') return treePos(ids, adj, opts.root, opts.direction || 'TB');
      const maxD = Math.max(0, ...depth.values());
      layers = Array.from({ length: maxD + 1 }, () => []);
      for (const id of ids) layers[depth.get(id)].push(id);
    }
    const inL = new Set(layers.flat());
    const extra = ids.filter(id => !inL.has(id));
    if (extra.length) layers = layers.concat([extra]);
    if (!keepOrder) layers = barycenterOrder(layers, adj);
    return orient(layeredPos(layers.map(l => l.filter(id => adj.has(id)))), opts.direction || 'TB');
  }
  // force (Fruchterman–Reingold), deterministic for a given seed
  return forcePos(ids, edges, adj, fixed, opts);
}

function treePos(ids, adj, root, direction) {
  const pos = new Map();
  const seen = new Set();
  let next = 0;
  const roots = [];
  if (root != null && adj.has(String(root))) roots.push(String(root));
  for (const id of ids) roots.push(id);
  for (const r of roots) {
    if (seen.has(r)) continue;
    // BFS tree
    const children = new Map(), depth = new Map([[r, 0]]);
    seen.add(r);
    const q = [r];
    for (let i = 0; i < q.length; i++) {
      const u = q[i];
      children.set(u, []);
      for (const v of adj.get(u)) if (!seen.has(v)) { seen.add(v); depth.set(v, depth.get(u) + 1); children.get(u).push(v); q.push(v); }
    }
    const place = (u) => {
      const ch = children.get(u);
      if (!ch.length) { pos.set(u, [next++, depth.get(u)]); return; }
      ch.forEach(place);
      const x = (pos.get(ch[0])[0] + pos.get(ch[ch.length - 1])[0]) / 2;
      pos.set(u, [x, depth.get(u)]);
    };
    place(r);
    next += 0.5;
  }
  return orient(pos, direction);
}

function forcePos(ids, edges, adj, fixed, opts) {
  const n = ids.length;
  const rng = makeRng(opts.seed == null ? 1 : opts.seed);
  const P = new Map();
  const init = circlePos(Math.max(1, n), 0.5);
  ids.forEach((id, i) => {
    if (fixed.has(id)) P.set(id, fixed.get(id).slice());
    else P.set(id, [init[i][0] + rng.range(-0.15, 0.15), init[i][1] + rng.range(-0.15, 0.15)]);
  });
  if (n <= 1) return P;
  // normalise fixed coordinates into the unit box scale used by the simulation
  let fScale = 1;
  if (fixed.size) {
    let mx = 0;
    for (const id of ids) if (fixed.has(id)) { const p = fixed.get(id); mx = Math.max(mx, Math.abs(p[0]), Math.abs(p[1])); }
    fScale = mx > 0 ? 0.5 / mx : 1;
    for (const id of ids) if (fixed.has(id)) { const p = fixed.get(id); P.set(id, [p[0] * fScale, p[1] * fScale]); }
  }
  const k = Math.sqrt(1 / n);
  const iters = Math.max(50, Math.min(1000, opts.iterations || 350));
  let t = 0.12;
  const E = edges.filter(([u, v]) => u !== v && P.has(u) && P.has(v));
  for (let it = 0; it < iters; it++) {
    const D = new Map(ids.map(id => [id, [0, 0]]));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = P.get(ids[i]), b = P.get(ids[j]);
      let dx = a[0] - b[0], dy = a[1] - b[1];
      let d = Math.hypot(dx, dy);
      if (d < 1e-6) { dx = 1e-3 * (i - j); dy = 1e-3; d = Math.hypot(dx, dy); }
      const f = k * k / d;
      const da = D.get(ids[i]), db = D.get(ids[j]);
      da[0] += dx / d * f; da[1] += dy / d * f; db[0] -= dx / d * f; db[1] -= dy / d * f;
    }
    for (const [u, v] of E) {
      const a = P.get(u), b = P.get(v);
      const dx = a[0] - b[0], dy = a[1] - b[1];
      const d = Math.max(Math.hypot(dx, dy), 1e-6);
      const f = d * d / k;
      const da = D.get(u), db = D.get(v);
      da[0] -= dx / d * f; da[1] -= dy / d * f; db[0] += dx / d * f; db[1] += dy / d * f;
    }
    for (const id of ids) {
      if (fixed.has(id)) continue;
      const p = P.get(id), d = D.get(id);
      d[0] -= p[0] * k * 0.6; d[1] -= p[1] * k * 0.6; // gravity keeps components together
      const L = Math.hypot(d[0], d[1]);
      if (L > 0) { const s = Math.min(L, t) / L; p[0] += d[0] * s; p[1] += d[1] * s; }
    }
    t = Math.max(0.002, t * 0.985);
  }
  return P;
}
