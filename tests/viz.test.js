// Visualization engine: validator (shared/viz-spec.js), pure math (app/viz/geom.js, expr.js), pure renderers,
// sandbox isolation invariants, and the demo page's examples.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

import { validateViz, vizIds, vizStrings, graphModel, VIZ_KINDS } from '../shared/viz-spec.js';
import { makeRng, seedOf, namedGraph, layoutGraph, hull3d, convexHull2, isBipartite, GENERATOR_NAMES } from '../app/viz/geom.js';
import { evalExpr, checkExpr, compileExpr, interpolate, makeScope, ExprError } from '../app/viz/expr.js';
import { resolveState, look } from '../app/viz/core.js';
import { buildLegacySVG } from '../app/viz/legacy.js';
import { sandboxInit, sandboxHeight } from '../app/viz/kinds/sandbox.js';
import { scanMd } from '../shared/md.js';

globalThis.katex = katex; // formula/matrix renderers use the browser global
const { renderFrame, KIND_RENDERERS } = await import('../app/viz/index.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const errorsOf = (issues) => issues.filter(i => i.level === 'error');
const strictErrors = (viz) => errorsOf(validateViz(viz, { path: 'viz', strict: true }));

/* ---------------- V1 data and demo specs ---------------- */
function v1Visualizations() {
  const dir = ['legacy/data-v1', 'data'].map(d => path.join(ROOT, d)).find(d => fs.existsSync(d));
  const out = [];
  if (!dir) return out;
  const find = (o, where) => {
    if (Array.isArray(o)) o.forEach((x, i) => find(x, `${where}[${i}]`));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) {
      if (k === 'visualization' && v && typeof v === 'object' && !Array.isArray(v)) out.push({ where: `${where}.${k}`, v });
      else find(v, `${where}.${k}`);
    }
  };
  const walk = (d) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.json')) find(JSON.parse(fs.readFileSync(p, 'utf8')), path.relative(ROOT, p));
    }
  };
  walk(dir);
  return out;
}
const demoSpecs = () => JSON.parse(read('app/viz/demo.html').match(/<script type="application\/json" id="specs">([\s\S]*?)<\/script>/)[1]);

/* ---------------- validator ---------------- */
test('every V1 visualization validates as kind "legacy" with zero errors (strict and non-strict)', () => {
  const all = v1Visualizations();
  assert.ok(all.length >= 300, `found only ${all.length} V1 visualizations`);
  for (const { where, v } of all) {
    const viz = Object.assign({ kind: 'legacy' }, v);
    for (const strict of [false, true]) {
      const errs = errorsOf(validateViz(viz, { path: where, strict }));
      assert.deepEqual(errs, [], `${where}: ${errs.map(e => e.path + ' ' + e.msg).join('; ')}`);
    }
  }
});

test('every V1 visualization renders with the ported V1 renderer', () => {
  for (const { where, v } of v1Visualizations()) {
    const svg = buildLegacySVG(Object.assign({ kind: 'legacy' }, v));
    assert.match(svg, /^<svg[\s>]/, where);
    assert.doesNotMatch(svg, /<script|javascript:|\son[a-z]+=/i, where);
  }
});

test('legacy: values written raw into SVG attributes are rejected', () => {
  const base = { kind: 'legacy', type: 'complex_2d', vertices: [[0, 0], [1, 0]], edges: [{ from: 0, to: 1 }] };
  assert.equal(strictErrors(base).length, 0);
  assert.ok(strictErrors({ ...base, edges: [{ from: 0, to: 1, color: 'red" onmouseover="x' }] }).length > 0);
  assert.ok(strictErrors({ kind: 'legacy', type: 'custom_2d', primitives: [{ shape: 'label', at: [0, 0], text: 'a', anchor: 'x" y="' }] }).length > 0);
  assert.ok(strictErrors({ kind: 'legacy', type: 'nope' }).length > 0);
});

test('unknown kind is an error; unknown keys are errors when strict, warnings otherwise', () => {
  assert.ok(strictErrors({ kind: 'chart' }).length > 0);
  assert.ok(strictErrors(null).length > 0);
  const viz = { kind: 'graph', vertices: ['a', 'b'], edges: [['a', 'b']], colour: 'red' };
  assert.equal(strictErrors(viz).length, 1);
  const loose = validateViz(viz, { path: 'viz', strict: false });
  assert.equal(errorsOf(loose).length, 0);
  assert.ok(loose.some(i => i.level === 'warn' && i.path === 'viz.colour'));
});

test('frames may reference only existing ids (elements, generated ids, sub-ids, sets)', () => {
  const g = { kind: 'graph', generator: { name: 'petersen' }, sets: { M: ['1-6', '2-7'] }, frames: [{ highlight: ['M', '1', '6-8'] }] };
  assert.deepEqual(strictErrors(g), []);
  const ids = vizIds(g);
  for (const id of ['1', '10', '1-2', '1-6', 'M']) assert.ok(ids.has(id), id);
  const bad = strictErrors({ ...g, frames: [{ highlight: ['1-3'] }] }); // not an edge of the Petersen graph
  assert.equal(bad.length, 1);
  assert.match(bad[0].path, /frames\[0\]\.highlight/);
  assert.ok(strictErrors({ ...g, frames: [{ hide: ['zzz'] }] }).length > 0);
  assert.ok(strictErrors({ ...g, sets: { M: ['nope'] } }).length > 0);
  assert.ok(strictErrors({ ...g, frames: [{ highlight: { pink: ['1'] } }] }).length > 0, 'unknown colour name');
  // sub-ids: pointset members / hull, polyhedron faces and vertices, matrix cells
  assert.deepEqual(strictErrors({ kind: 'plane', elements: [{ type: 'pointset', id: 'S', points: [[0, 0], [1, 0], [0, 1]], hull: true }], frames: [{ highlight: ['S.hull', 'S.2'] }] }), []);
  assert.deepEqual(strictErrors({ kind: 'matrix', rows: [[1, 2], [3, 4]], frames: [{ highlight: ['r1', 'c2', 'r2c1'] }] }), []);
  assert.ok(strictErrors({ kind: 'matrix', rows: [[1, 2], [3, 4]], frames: [{ highlight: ['r3c1'] }] }).length > 0);
  const cube = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  assert.deepEqual(strictErrors({ kind: 'space', elements: [{ type: 'polyhedron', id: 'C', points: cube }], frames: [{ highlight: ['C.1-2-3-4', 'C.2-3', 'C.7'] }] }), []);
  assert.ok(strictErrors({ kind: 'space', elements: [{ type: 'polyhedron', id: 'C', points: cube }], frames: [{ highlight: ['C.1-7'] }] }).length > 0, 'not an edge of the cube');
});

test('graph: auto edge ids, duplicates get :k, ids are validated', () => {
  const m = graphModel({ kind: 'graph', directed: true, edges: [['p', 'q'], ['p', 'q'], { from: 'q', to: 'p', id: 'back' }] });
  assert.deepEqual(m.edges.map(e => e.id), ['p-q', 'p-q:2', 'back']);
  assert.deepEqual(m.order, ['p', 'q']);
  assert.ok(strictErrors({ kind: 'graph', vertices: ['a b'] }).length > 0);
  assert.ok(strictErrors({ kind: 'graph', edges: [['a', 'b']], vertices: ['a'] }).length === 0, 'edge endpoints create vertices');
  assert.ok(strictErrors({ kind: 'graph', generator: { name: 'petersen2' } }).length > 0);
  assert.ok(strictErrors({ kind: 'graph', generator: { name: 'complete', n: 500 } }).length > 0);
});

test('params, controls and expressions are checked', () => {
  const plane = (extra) => ({ kind: 'plane', params: { a: 1 }, elements: [{ type: 'fn', y: 'a*x^2' }], ...extra });
  assert.deepEqual(strictErrors(plane({ controls: [{ type: 'slider', param: 'a', min: 0, max: 2 }] })), []);
  assert.ok(strictErrors(plane({ params: { t: 1 } })).length > 0, 'reserved name');
  assert.ok(strictErrors(plane({ elements: [{ type: 'fn', y: 'b*x' }] })).length > 0, 'undeclared parameter');
  assert.ok(strictErrors(plane({ elements: [{ type: 'fn', y: 'alert(1)' }] })).length > 0);
  assert.deepEqual(strictErrors(plane({ controls: [{ type: 'slider', param: 'k', min: 0, max: 1 }], elements: [{ type: 'fn', y: 'k*x' }] })), [], 'a control declares its parameter');
  assert.ok(strictErrors(plane({ controls: [{ type: 'slider', param: 'a', min: 2, max: 1 }] })).length > 0);
  assert.ok(strictErrors(plane({ elements: [{ type: 'point', id: 'P', at: [0, 0], drag: true }] })).length > 0, 'drag needs [param, param]');
  assert.deepEqual(strictErrors(plane({ params: { a: 1, b: 0 }, elements: [{ type: 'point', id: 'P', at: ['a', 'b'], drag: true }] })), []);
  assert.ok(strictErrors(plane({ elements: [{ type: 'segment', from: 'P', to: [1, 1] }] })).length > 0, 'unknown point id');
  assert.ok(strictErrors({ kind: 'matrix', rows: [[1]], controls: [{ type: 'slider', param: 'a', min: 0, max: 1 }] }).length > 0, 'matrix has no params');
  assert.ok(strictErrors({ kind: 'cd', nodes: [{ id: 'A', at: [0, 0] }], arrows: [], controls: [{ type: 'reseed' }] }).length > 0);
});

test('compare needs 2–4 frames', () => {
  const g = { kind: 'graph', vertices: ['a'], compare: true };
  assert.ok(strictErrors({ ...g, frames: [{}] }).length > 0);
  assert.deepEqual(strictErrors({ ...g, frames: [{}, {}] }), []);
  assert.ok(strictErrors({ ...g, frames: [{}, {}], compare: [0, 5] }).length > 0);
});

test('sandbox specs', () => {
  assert.deepEqual(strictErrors({ kind: 'sandbox', code: 'mq.text("hi")', height: 200 }), []);
  assert.ok(strictErrors({ kind: 'sandbox' }).length > 0);
  assert.ok(strictErrors({ kind: 'sandbox', code: 'fetch("https://x")' }).length > 0);
  assert.ok(strictErrors({ kind: 'sandbox', code: 'localStorage.x' }).length > 0);
  assert.ok(strictErrors({ kind: 'sandbox', code: 'x', height: 5000 }).length > 0);
  assert.ok(strictErrors({ kind: 'sandbox', code: 'x'.repeat(20001) }).length > 0);
  const init = sandboxInit({ kind: 'sandbox', code: 'mq.text(1)', params: { n: 3 }, seed: 'abc' }, 'N1');
  assert.deepEqual(Object.keys(init).sort(), ['code', 'colors', 'nonce', 'params', 'seed', 'type']);
  assert.equal(init.type, 'init');
  assert.equal(init.seed, seedOf('abc'));
  assert.deepEqual(structuredClone(init), init);
  assert.equal(sandboxHeight({ height: 5 }), 80);
  assert.equal(sandboxHeight({}), 360);
});

test('VIZ_KINDS covers every renderer', () => {
  for (const k of Object.keys(KIND_RENDERERS)) assert.ok(VIZ_KINDS.includes(k));
  assert.ok(VIZ_KINDS.includes('sandbox') && VIZ_KINDS.includes('legacy'));
});

/* ---------------- sandbox isolation invariants ---------------- */
test('sandbox isolation: separate page, own CSP, opaque-origin guard, no allow-same-origin', () => {
  const html = read('app/viz/sandbox.html');
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  assert.ok(csp, 'sandbox.html has a CSP meta tag');
  const dir = Object.fromEntries(csp[1].split(';').map(s => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  assert.deepEqual(dir['default-src'], ["'none'"]);
  assert.deepEqual(dir['connect-src'], ["'none'"]);
  for (const k of ['frame-src', 'worker-src', 'object-src', 'form-action', 'base-uri']) assert.deepEqual(dir[k], ["'none'"], k);
  for (const k of ['script-src', 'style-src', 'font-src']) {
    for (const src of dir[k].filter(s => !s.startsWith("'"))) assert.ok(src.startsWith('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/'), `${k} ${src}`);
    assert.ok(!dir[k].includes("'self'") && !dir[k].includes('*') && !dir[k].includes('https:'), k);
  }
  assert.ok(!dir['img-src'].some(s => /^https?:/.test(s)));
  assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<script'), 'CSP comes before any script');
  assert.match(html, /self\.origin !== 'null'/, 'refuses to run with a real origin');
  assert.match(html, /e\.source !== window\.parent/);

  const idx = read('app/viz/index.js').replace(/\/\/.*$/gm, ''); // code only, not comments
  assert.match(idx, /sandbox: 'allow-scripts'/);
  assert.doesNotMatch(idx, /['"`][^'"`\n]*allow-same-origin/, 'allow-same-origin must never be set');
  assert.doesNotMatch(idx, /srcdoc|\beval\(|new Function/);
  assert.match(idx, /e\.source !== frame\.contentWindow/);

  // the viewer's own CSP stays strict (this is why the sandbox is a separate page, not srcdoc)
  const shell = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/);
  if (shell) {
    const scriptSrc = shell[1].split(';').map(s => s.trim()).find(s => s.startsWith('script-src')) || '';
    assert.doesNotMatch(scriptSrc, /unsafe-inline|unsafe-eval/);
  }
});

test('engine code never evaluates strings outside the sandbox page', () => {
  const dir = path.join(ROOT, 'app/viz');
  const files = ['index.js', 'core.js', 'geom.js', 'expr.js', 'legacy.js', ...fs.readdirSync(path.join(dir, 'kinds')).map(f => 'kinds/' + f)];
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(src, /\beval\s*\(|new\s+Function\s*\(|\bFunction\s*\(\s*['"`]|setTimeout\s*\(\s*['"`]/, f);
  }
});

/* ---------------- seeded RNG and layouts ---------------- */
test('seeded RNG is deterministic', () => {
  const seq = (s) => { const r = makeRng(s); return Array.from({ length: 6 }, () => r.random()); };
  assert.deepEqual(seq(7), seq(7));
  assert.notDeepEqual(seq(7), seq(8));
  assert.equal(seedOf('abc'), seedOf('abc'));
  assert.equal(seedOf(42), 42);
  for (const x of seq(123)) assert.ok(x >= 0 && x < 1);
});

test('graph layouts are deterministic for a seed', () => {
  const g = namedGraph('gnp', { n: 12, p: 0.3 }, 5);
  const ids = g.vertices.map(v => v.id);
  const A = layoutGraph(ids, g.edges, { layout: 'force', seed: 9 });
  const B = layoutGraph(ids, g.edges, { layout: 'force', seed: 9 });
  assert.deepEqual([...A.entries()], [...B.entries()]);
  for (const [, p] of A) assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]));
  assert.deepEqual(namedGraph('gnp', { n: 12, p: 0.3 }, 5).edges, g.edges, 'same seed, same random graph');
  assert.notDeepEqual(namedGraph('gnp', { n: 12, p: 0.3 }, 6).edges, g.edges);
  const t = namedGraph('random_tree', { n: 9 }, 3);
  const T = layoutGraph(t.vertices.map(v => v.id), t.edges, { layout: 'tree', root: '1' });
  assert.equal(T.size, 9);
  // a mounted figure with the same seed draws the same picture
  const viz = { kind: 'graph', generator: { name: 'random_tree', n: 10 }, seed: 4 };
  assert.equal(renderFrame(viz).svg, renderFrame(viz).svg);
  assert.notEqual(renderFrame(viz).svg, renderFrame(viz, 0, { reseeds: 1 }).svg);
});

test('named graphs have the right sizes', () => {
  const size = (name, args) => { const g = namedGraph(name, args); return [g.vertices.length, g.edges.length]; };
  assert.deepEqual(size('petersen'), [10, 15]);
  assert.deepEqual(size('hypercube', { d: 3 }), [8, 12]);
  assert.deepEqual(size('complete_bipartite', { m: 3, n: 3 }), [6, 9]);
  assert.deepEqual(size('complete', { n: 5 }), [5, 10]);
  assert.deepEqual(size('cycle', { n: 7 }), [7, 7]);
  assert.deepEqual(size('wheel', { n: 6 }), [7, 12]);
  assert.deepEqual(size('grid', { rows: 3, cols: 4 }), [12, 17]);
  assert.deepEqual(size('random_tree', { n: 11 }), [11, 10]);
  const P = namedGraph('petersen'), Q = namedGraph('hypercube', { d: 3 });
  assert.equal(isBipartite(P.vertices.map(v => v.id), P.edges), false);
  assert.equal(isBipartite(Q.vertices.map(v => v.id), Q.edges), true);
  for (const name of GENERATOR_NAMES) assert.ok(namedGraph(name, {}, 1).vertices.length > 0, name);
});

/* ---------------- hulls ---------------- */
test('3D hull of a cube: 6 quadrilateral faces, 12 edges, 8 vertices; interior points dropped', () => {
  const cube = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const H = hull3d([...cube, [0.5, 0.5, 0.5], [0.2, 0.7, 0.4]]);
  assert.equal(H.faces.length, 6);
  assert.ok(H.faces.every(f => f.length === 4));
  assert.equal(H.edges.length, 12);
  assert.deepEqual([...H.vertices].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
  // outward normals
  H.faces.forEach((f, i) => {
    const c = f.reduce((s, k) => s.map((x, j) => x + cube[k][j] / f.length), [0, 0, 0]);
    const n = H.normals[i];
    assert.ok(n[0] * (c[0] - 0.5) + n[1] * (c[1] - 0.5) + n[2] * (c[2] - 0.5) > 0);
  });
  assert.equal(hull3d([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]).faces.length, 4);
  assert.equal(hull3d([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]]), null, 'coplanar input has no 3D hull');
  assert.deepEqual(convexHull2([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]).length, 4);
});

/* ---------------- expression language ---------------- */
test('expressions evaluate with the usual precedence', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
  near(evalExpr('2x^2+1', { x: 3 }), 19);
  near(evalExpr('-2^2', {}), -4);
  near(evalExpr('2^3^2', {}), 512);
  near(evalExpr('2 ** 3', {}), 8);
  near(evalExpr('(1+2)*3 - 4/2', {}), 7);
  near(evalExpr('if(x>1, 10, 20)', { x: 2 }), 10);
  near(evalExpr('binom(5,2) + fact(4)', {}), 34);
  near(evalExpr('atan2(1,1)*4', {}), Math.PI);
  near(evalExpr('mod(-1,3)', {}), 2);
  near(evalExpr('1<2 && 2<3', {}), 1);
  near(evalExpr('sqrt(a^2+b^2)', { a: 3, b: 4 }), 5);
  near(evalExpr('ln(e) + log10(1000) + cos(pi)', {}), 3);
  assert.equal(interpolate('a={{2*a}}, b={{a/3}}', makeScope({ a: 2 }, 1)), 'a=4, b=0.67');
  const r1 = evalExpr('rnd(1)', makeScope({}, 5)), r2 = evalExpr('rnd(1)', makeScope({}, 5));
  assert.equal(r1, r2);
});

test('expressions reject anything that is not arithmetic', () => {
  const allowed = new Set(['x', 'a']);
  for (const src of ['constructor', '__proto__', 'alert(1)', 'a.b', 'x[0]', '"s"', "'s'", 'x y', 'a=1', 'a;1', '`x`',
    'toString', 'valueOf(1)', 'globalThis', 'this', 'x => x', '1<2<3', 'sin', '('.repeat(200) + '1' + ')'.repeat(200), 'x' + '+x'.repeat(600)]) {
    assert.notEqual(checkExpr(src, allowed), null, src);
  }
  assert.throws(() => compileExpr('alert(1)'), ExprError);
  assert.ok(Number.isNaN(evalExpr('toString', {})), 'only own numeric scope values are visible');
  assert.equal(Object.getPrototypeOf(makeScope({ a: 1 }, 1)), null);
  assert.equal(checkExpr('a*sin(x)+rnd(2)', allowed), null);
});

/* ---------------- frame state ---------------- */
test('frame state: sets expand, focus dims the rest, highlight beats dim, base hidden can be shown', () => {
  const spec = { sets: { S: ['a', 'b'] }, vertices: [{ id: 'h', hidden: true }] };
  const st = resolveState(spec, { highlight: { blue: ['S'] }, focus: ['a'], show: ['h'] }, []);
  assert.equal(look(st, 'a').hl, 'blue');
  assert.equal(look(st, 'b').hl, 'blue');
  assert.equal(look(st, 'b').dim, false, 'highlighted items are never dimmed');
  assert.equal(look(st, 'c').dim, true);
  const st2 = resolveState(spec, { hide: ['S'] }, [{ highlight: ['c'] }]);
  assert.equal(look(st2, 'a').hidden, true);
  assert.equal(look(st2, 'c').hl, 'accent', 'toggle overlays add to the frame');
});

/* ---------------- renderers ---------------- */
const NASTY = '<img src=x onerror=alert(1)>';
// a raw tag, an event-handler attribute, a javascript: URL in an attribute, or a class KaTeX was not allowed to emit
const ACTIVE = /<(img|script|iframe|object|embed|foreignObject)\b|<[a-z][^>]*\son[a-z]+\s*=|<[a-z][^>]*\s(href|src|xlink:href)\s*=\s*["']?\s*javascript:|class="[^"]*evil/i;
test('renderers escape text and never emit active content', () => {
  const specs = [
    { kind: 'graph', vertices: [{ id: 'a', label: NASTY }, 'b'], edges: [{ from: 'a', to: 'b', label: NASTY }] },
    { kind: 'plane', elements: [{ type: 'point', id: 'P', at: [0, 0], label: NASTY }, { type: 'label', at: [1, 1], text: NASTY }] },
    { kind: 'matrix', rows: [[NASTY, '$x$'], ['1', '2']], rowNotes: [NASTY, null] },
    { kind: 'cd', nodes: [{ id: 'A', at: [0, 0], label: NASTY }, { id: 'B', at: [1, 0] }], arrows: [{ from: 'A', to: 'B', label: NASTY }] },
    { kind: 'formula', parts: [{ id: 'p', tex: '\\href{javascript:alert(1)}{x} + \\htmlClass{evil}{y}' }] },
    { kind: 'space', elements: [{ type: 'point', id: 'P', at: [0, 0, 0], label: NASTY }, { type: 'point', at: [1, 1, 1] }] },
  ];
  for (const spec of specs) {
    const out = renderFrame(spec);
    const markup = out.html != null ? out.html : out.svg;
    assert.doesNotMatch(markup, ACTIVE, spec.kind);
    for (const L of out.labels || []) assert.ok(typeof L.text === 'string' && Number.isFinite(L.x) && Number.isFinite(L.y));
  }
});

test('highlight paints with the accent colour; hide removes; frames are independent', () => {
  const viz = { kind: 'graph', vertices: ['a', 'b', 'c'], edges: [['a', 'b'], ['b', 'c']], frames: [{}, { highlight: ['a-b'] }, { hide: ['b-c'] }, {}] };
  const [f0, f1, f2, f3] = [0, 1, 2, 3].map(k => renderFrame(viz, k).svg);
  assert.doesNotMatch(f0, /#B77F27/i);
  assert.match(f1, /#B77F27/i);
  assert.ok(f2.length < f0.length);
  assert.equal(f3, f0, 'frames do not accumulate');
});

test('space: polyhedron faces/edges render and the camera changes the projection', () => {
  const cube = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const viz = { kind: 'space', elements: [{ type: 'polyhedron', id: 'C', points: cube }], frames: [{}, { highlight: ['C.1-2-3-4'], camera: { az: 80, el: 10 } }] };
  const a = renderFrame(viz, 0), b = renderFrame(viz, 1);
  assert.equal((a.svg.match(/data-id="C\.\d+-\d+-\d+-\d+"/g) || []).length, 6, 'six faces');
  assert.equal((a.svg.match(/data-id="C\.\d+-\d+"/g) || []).length, 12, 'twelve edges');
  assert.match(b.svg, /stroke="#B77F27"/i, "highlighted face is outlined in the accent colour");
  assert.notEqual(a.svg.replace(/#B77F27|rgba\([^)]*\)/gi, ''), b.svg.replace(/#B77F27|rgba\([^)]*\)/gi, ''));
});

test('plane: sliders change the picture, draggable points are exposed', () => {
  const viz = { kind: 'plane', view: [-2, 2, -1, 3], params: { a: 1 }, controls: [{ type: 'slider', param: 'a', min: -1, max: 1 }],
    elements: [{ type: 'fn', id: 'f', y: 'a*x^2' }, { type: 'point', id: 'P', at: ['a', 0], drag: true }] };
  const a = renderFrame(viz), b = renderFrame(viz, 0, { params: { a: -1 } });
  assert.notEqual(a.svg, b.svg);
  assert.match(a.svg, /data-drag="P"/);
  assert.deepEqual(a.toWorld(...[260, a.H / 2]).map(v => Math.round(v * 10) / 10), [0, 1]);
});

/* ---------------- demo page ---------------- */
test('demo examples cover every kind, validate strictly and render every frame', () => {
  const specs = demoSpecs();
  const kinds = new Set(specs.map(s => s.viz.kind));
  for (const k of VIZ_KINDS) assert.ok(kinds.has(k), `demo has no ${k} example`);
  assert.ok(specs.some(s => s.viz.compare), 'demo shows compare');
  assert.ok(specs.some(s => (s.viz.controls || []).some(c => c.type === 'reseed')), 'demo shows reseed');
  for (const [i, { viz }] of specs.entries()) {
    const issues = validateViz(viz, { path: `demo[${i}]`, strict: true });
    assert.deepEqual(issues, [], JSON.stringify(issues));
    if (!KIND_RENDERERS[viz.kind]) continue;
    const n = Array.isArray(viz.frames) && viz.frames.length ? viz.frames.length : 1;
    for (let k = 0; k < n; k++) {
      const out = renderFrame(viz, k);
      const markup = out.html != null ? out.html : out.svg;
      assert.ok(markup.length > 0);
      assert.doesNotMatch(markup, /NaN|undefined|Infinity/, `demo[${i}] frame ${k}`);
    }
  }
});

test('demo label and caption math parses with KaTeX', () => {
  for (const [i, { viz }] of demoSpecs().entries()) {
    for (const s of vizStrings(viz)) {
      const text = s.text.replace(/\{\{[^}]*\}\}/g, '0');
      const maths = s.mode === 'tex' ? [{ tex: text, display: false }] : scanMd(text).math;
      for (const m of maths) {
        assert.doesNotThrow(() => katex.renderToString(m.tex, { displayMode: m.display, throwOnError: true, strict: 'ignore' }), `demo[${i}] ${s.path}: ${m.tex}`);
      }
    }
  }
});
