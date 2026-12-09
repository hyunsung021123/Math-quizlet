// app/viz/expr.js — the safe arithmetic expression language used by viz specs (docs/v2/viz.md §식).
//
// Pure module (no DOM). Never uses eval / new Function: source is tokenized, parsed by recursive descent
// into a small AST, and compiled into a tree of closures. Identifiers resolve only against
//   (1) the fixed constant table (pi, e, tau),
//   (2) the fixed function table below,
//   (3) variable names the caller explicitly allows (params, x, t, …).
// Anything else is a compile error, so expressions cannot reach globals, prototypes or the DOM.
//
//   parseExpr(src)               -> AST (throws ExprError)
//   exprVars(ast)                -> Set of free variable names
//   compileExpr(src, allowed?)   -> fn(scope) -> number   (throws ExprError)
//   evalExpr(src, scope)         -> number                 (variables = keys of scope)
//   checkExpr(src, allowed)      -> null | error message   (for the validator)
//
// Grammar (low → high precedence):  a || b,  a && b,  a < b (<= > >= == !=),  a + b,  a * b (also 2x, 2(x+1)),
// unary - + !,  a ^ b (right-assoc; -x^2 = -(x^2)),  f(args), (…), numbers, names.
// Booleans are 1/0. if(c, a, b) selects. rnd(k) is a deterministic pseudo-random number in [0,1) from (seed, k).

export const EXPR_MAX_LEN = 1000;
const MAX_NODES = 4000;
const MAX_DEPTH = 80;

export class ExprError extends Error {
  constructor(msg, pos) { super(msg); this.name = 'ExprError'; this.pos = pos; }
}

export const EXPR_CONSTS = Object.freeze({ pi: Math.PI, e: Math.E, tau: 2 * Math.PI });

function fact(n) {
  n = Math.round(n);
  if (n < 0) return NaN;
  if (n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
function binom(n, k) {
  n = Math.round(n); k = Math.round(k);
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = r * (n - k + i) / i;
  return Math.round(r);
}

// name -> [minArgs, maxArgs, impl]
const FUNC_TABLE = {
  sin: [1, 1, Math.sin], cos: [1, 1, Math.cos], tan: [1, 1, Math.tan],
  asin: [1, 1, Math.asin], acos: [1, 1, Math.acos], atan: [1, 1, Math.atan], atan2: [2, 2, Math.atan2],
  sinh: [1, 1, Math.sinh], cosh: [1, 1, Math.cosh], tanh: [1, 1, Math.tanh],
  asinh: [1, 1, Math.asinh], acosh: [1, 1, Math.acosh], atanh: [1, 1, Math.atanh],
  exp: [1, 1, Math.exp], ln: [1, 1, Math.log],
  log: [1, 2, (x, b) => (b === undefined ? Math.log(x) : Math.log(x) / Math.log(b))],
  log10: [1, 1, Math.log10], log2: [1, 1, Math.log2],
  sqrt: [1, 1, Math.sqrt], cbrt: [1, 1, Math.cbrt], abs: [1, 1, Math.abs], sign: [1, 1, Math.sign],
  floor: [1, 1, Math.floor], ceil: [1, 1, Math.ceil], round: [1, 1, Math.round], trunc: [1, 1, Math.trunc],
  min: [1, 32, Math.min], max: [1, 32, Math.max], hypot: [1, 32, Math.hypot],
  pow: [2, 2, Math.pow],
  mod: [2, 2, (a, b) => ((a % b) + b) % b],
  clamp: [3, 3, (x, a, b) => Math.min(Math.max(x, a), b)],
  if: [3, 3, (c, a, b) => (c ? a : b)],
  fact: [1, 1, fact], binom: [2, 2, binom],
  rad: [1, 1, (d) => d * Math.PI / 180], deg: [1, 1, (r) => r * 180 / Math.PI],
  rnd: [1, 1, null], // special: needs the seed from scope
};
export const EXPR_FUNCS = Object.freeze(Object.keys(FUNC_TABLE));
const FUNCS = new Map(Object.entries(FUNC_TABLE));
const RESERVED = new Set([...Object.keys(EXPR_CONSTS), ...Object.keys(FUNC_TABLE)]);
export function isReservedName(name) { return RESERVED.has(name); }

// deterministic hash of (seed, k) -> [0,1)
export function hashUnit(seed, k) {
  let h = (Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.round(k * 1000) | 0) + 0x632be5ab, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/* ---------- tokenizer ---------- */
const OPS2 = ['<=', '>=', '==', '!=', '&&', '||', '**'];
const OPS1 = '+-*/^(),<>!';

function tokenize(src) {
  const toks = [];
  let i = 0;
  const s = src;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
    const num = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i, i + 64));
    if (num && /[0-9.]/.test(c)) {
      toks.push({ t: 'num', v: Number(num[0]), pos: i });
      i += num[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      toks.push({ t: 'id', v: s.slice(i, j), pos: i });
      i = j;
      continue;
    }
    const two = s.slice(i, i + 2);
    if (OPS2.includes(two)) { toks.push({ t: 'op', v: two === '**' ? '^' : two, pos: i }); i += 2; continue; }
    if (OPS1.includes(c)) { toks.push({ t: 'op', v: c, pos: i }); i++; continue; }
    throw new ExprError(`허용되지 않는 문자 '${c}' (위치 ${i})`, i);
  }
  toks.push({ t: 'end', pos: s.length });
  return toks;
}

/* ---------- parser ---------- */
export function parseExpr(src) {
  if (typeof src === 'number') {
    if (!Number.isFinite(src)) throw new ExprError('유한한 수가 아닙니다', 0);
    return { t: 'num', v: src };
  }
  if (typeof src !== 'string') throw new ExprError('식은 문자열이어야 합니다', 0);
  if (src.length > EXPR_MAX_LEN) throw new ExprError(`식이 너무 깁니다(${src.length}자 > ${EXPR_MAX_LEN})`, 0);
  if (!src.trim()) throw new ExprError('빈 식', 0);
  const toks = tokenize(src);
  let k = 0, nodes = 0, depth = 0;
  const peek = () => toks[k];
  const isOp = (v) => toks[k].t === 'op' && toks[k].v === v;
  const node = (n) => { if (++nodes > MAX_NODES) throw new ExprError('식이 너무 복잡합니다', toks[k].pos); return n; };
  const enter = () => { if (++depth > MAX_DEPTH) throw new ExprError('괄호/연산 중첩이 너무 깊습니다', toks[k].pos); };
  const leave = () => { depth--; };
  const expect = (v) => {
    if (!isOp(v)) throw new ExprError(`'${v}'가 필요합니다 (위치 ${peek().pos})`, peek().pos);
    k++;
  };

  function orExpr() {
    enter();
    let a = andExpr();
    while (isOp('||')) { k++; a = node({ t: 'bin', op: '||', a, b: andExpr() }); }
    leave();
    return a;
  }
  function andExpr() {
    let a = cmpExpr();
    while (isOp('&&')) { k++; a = node({ t: 'bin', op: '&&', a, b: cmpExpr() }); }
    return a;
  }
  function cmpExpr() {
    const a = addExpr();
    const t = peek();
    if (t.t === 'op' && ['<', '<=', '>', '>=', '==', '!='].includes(t.v)) {
      k++;
      const b = addExpr();
      const t2 = peek();
      if (t2.t === 'op' && ['<', '<=', '>', '>=', '==', '!='].includes(t2.v)) {
        throw new ExprError('비교 연산을 이어 쓸 수 없습니다(a < b && b < c 로 쓰세요)', t2.pos);
      }
      return node({ t: 'bin', op: t.v, a, b });
    }
    return a;
  }
  function addExpr() {
    let a = mulExpr();
    while (isOp('+') || isOp('-')) { const op = peek().v; k++; a = node({ t: 'bin', op, a, b: mulExpr() }); }
    return a;
  }
  function mulExpr() {
    let a = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) { const op = peek().v; k++; a = node({ t: 'bin', op, a, b: unary() }); continue; }
      // implicit multiplication only right after a number literal: 2x, 2(x+1), 3pi
      if (a.t === 'num' && a.lit && (peek().t === 'id' || isOp('('))) { a = node({ t: 'bin', op: '*', a, b: unary() }); continue; }
      break;
    }
    return a;
  }
  function unary() {
    if (isOp('-') || isOp('+') || isOp('!')) {
      const op = peek().v; k++;
      enter();
      const a = unary();
      leave();
      return op === '+' ? a : node({ t: 'un', op, a });
    }
    return power();
  }
  function power() {
    const base = primary();
    if (isOp('^')) {
      k++;
      enter();
      const ex = unary(); // right-assoc, allows 2^-x
      leave();
      return node({ t: 'bin', op: '^', a: base, b: ex });
    }
    return base;
  }
  function primary() {
    const t = peek();
    if (t.t === 'num') { k++; return node({ t: 'num', v: t.v, lit: true }); }
    if (t.t === 'id') {
      k++;
      if (isOp('(')) {
        if (!FUNCS.has(t.v)) throw new ExprError(`알 수 없는 함수 '${t.v}'`, t.pos);
        k++;
        const args = [];
        if (!isOp(')')) {
          args.push(orExpr());
          while (isOp(',')) { k++; args.push(orExpr()); }
        }
        expect(')');
        const [lo, hi] = FUNC_TABLE[t.v];
        if (args.length < lo || args.length > hi) throw new ExprError(`${t.v}()의 인자 개수가 맞지 않습니다`, t.pos);
        return node({ t: 'call', f: t.v, args });
      }
      if (FUNCS.has(t.v)) throw new ExprError(`'${t.v}'는 함수입니다 — ${t.v}(…)로 쓰세요`, t.pos);
      if (Object.prototype.hasOwnProperty.call(EXPR_CONSTS, t.v)) return node({ t: 'num', v: EXPR_CONSTS[t.v] });
      if (t.v.startsWith('__')) throw new ExprError(`허용되지 않는 이름 '${t.v}'`, t.pos);
      return node({ t: 'var', name: t.v, pos: t.pos });
    }
    if (isOp('(')) {
      k++;
      const e = orExpr();
      expect(')');
      return e;
    }
    if (t.t === 'end') throw new ExprError('식이 중간에 끝났습니다', t.pos);
    throw new ExprError(`예상하지 못한 '${t.v}' (위치 ${t.pos})`, t.pos);
  }

  const ast = orExpr();
  if (peek().t !== 'end') throw new ExprError(`식 뒤에 남은 내용 '${peek().v}' (위치 ${peek().pos})`, peek().pos);
  return ast;
}

export function exprVars(ast, out = new Set()) {
  if (!ast) return out;
  switch (ast.t) {
    case 'var': out.add(ast.name); break;
    case 'un': exprVars(ast.a, out); break;
    case 'bin': exprVars(ast.a, out); exprVars(ast.b, out); break;
    case 'call': ast.args.forEach(a => exprVars(a, out)); break;
  }
  return out;
}

/* ---------- compiler (closures, no eval) ---------- */
const BIN = {
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b,
  '^': (a, b) => Math.pow(a, b),
  '<': (a, b) => (a < b ? 1 : 0), '<=': (a, b) => (a <= b ? 1 : 0),
  '>': (a, b) => (a > b ? 1 : 0), '>=': (a, b) => (a >= b ? 1 : 0),
  '==': (a, b) => (Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) ? 1 : 0),
  '!=': (a, b) => (Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) ? 0 : 1),
};

function build(n) {
  switch (n.t) {
    case 'num': { const v = n.v; return () => v; }
    case 'var': {
      const name = n.name;
      return (s) => {
        const v = s && Object.prototype.hasOwnProperty.call(s, name) ? s[name] : NaN;
        return typeof v === 'number' ? v : (typeof v === 'boolean' ? (v ? 1 : 0) : NaN);
      };
    }
    case 'un': {
      const a = build(n.a);
      return n.op === '-' ? (s) => -a(s) : (s) => (a(s) ? 0 : 1);
    }
    case 'bin': {
      const a = build(n.a), b = build(n.b);
      if (n.op === '&&') return (s) => (a(s) && b(s) ? 1 : 0);
      if (n.op === '||') return (s) => (a(s) || b(s) ? 1 : 0);
      const f = BIN[n.op];
      return (s) => f(a(s), b(s));
    }
    case 'call': {
      const args = n.args.map(build);
      if (n.f === 'rnd') {
        const a = args[0];
        return (s) => hashUnit(s && typeof s.$seed === 'number' ? s.$seed : 1, a(s));
      }
      if (n.f === 'if') {
        const [c, x, y] = args;
        return (s) => (c(s) ? x(s) : y(s));
      }
      const impl = FUNC_TABLE[n.f][2];
      if (args.length === 1) { const a = args[0]; return (s) => impl(a(s)); }
      if (args.length === 2) { const a = args[0], b = args[1]; return (s) => impl(a(s), b(s)); }
      return (s) => impl(...args.map(g => g(s)));
    }
  }
  throw new ExprError('내부 오류: 알 수 없는 노드', 0);
}

const cache = new Map();
// allowed: iterable of variable names (null = allow any variable; values come from the scope at run time).
export function compileExpr(src, allowed = null) {
  const key = typeof src === 'number' ? null : src;
  let entry = key != null ? cache.get(key) : null;
  if (!entry) {
    const ast = parseExpr(src);
    entry = { ast, vars: exprVars(ast), fn: build(ast) };
    if (key != null) {
      if (cache.size > 2000) cache.clear();
      cache.set(key, entry);
    }
  }
  if (allowed) {
    const ok = allowed instanceof Set ? allowed : new Set(allowed);
    for (const v of entry.vars) {
      if (!ok.has(v)) throw new ExprError(`정의되지 않은 이름 '${v}'`, 0);
    }
  }
  return entry.fn;
}

export function evalExpr(src, scope = {}) {
  const s = Object.create(null);
  for (const [k, v] of Object.entries(scope)) s[k] = v;
  return compileExpr(src)(s);
}

// For validators: null if ok, else a message.
export function checkExpr(src, allowed) {
  try { compileExpr(src, allowed); return null; }
  catch (e) { return e instanceof ExprError ? e.message : String(e && e.message || e); }
}

// Make a scope object (null prototype) from params + extra variables.
export function makeScope(params, seed, extra) {
  const s = Object.create(null);
  if (params) for (const k of Object.keys(params)) s[k] = params[k];
  if (extra) for (const k of Object.keys(extra)) s[k] = extra[k];
  s.$seed = typeof seed === 'number' ? seed : 1;
  return s;
}

// Evaluate a "number or expression" field. Returns NaN on failure (never throws).
export function num(v, scope, fallback = NaN) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    try {
      const r = compileExpr(v)(scope);
      return Number.isFinite(r) ? r : fallback;
    } catch (e) { return fallback; }
  }
  if (typeof v === 'boolean') return v ? 1 : 0;
  return fallback;
}

// Replace {{expr}} in a label with the formatted value. digits: decimals (trailing zeros trimmed).
export function interpolate(text, scope, digits = 2) {
  if (typeof text !== 'string' || text.indexOf('{{') < 0) return text;
  return text.replace(/\{\{([^{}]{1,200})\}\}/g, (m, src) => {
    try {
      const v = compileExpr(src)(scope);
      return formatNumber(v, digits);
    } catch (e) { return m; }
  });
}

export function formatNumber(v, digits = 2) {
  if (!Number.isFinite(v)) return v > 0 ? '\\infty' : (v < 0 ? '-\\infty' : '?');
  const f = Math.pow(10, Math.max(0, Math.min(8, digits | 0)));
  let r = Math.round(v * f) / f;
  if (Object.is(r, -0)) r = 0;
  return String(r);
}
