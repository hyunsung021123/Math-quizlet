// shared/schema.js — the mechanical source of truth for mq@2 content (docs/v2/content-format.md).
// Pure module: used by the viewer (defensive loading) and by tools/validate.mjs (publishing gate).
//
// Every check returns issues: { level: 'error' | 'warn', path, msg }.
// "규격은 엄격하게": errors block publishing. Pedagogy (order, counts, page composition) is never checked.
import { scanMd } from './md.js';
import { validateViz } from './viz-spec.js';

export const SCHEMA = { library: 'mq/library@2', source: 'mq/source@2', unit: 'mq/unit@2', index: 'mq/index@2' };
export const SOURCE_KINDS = ['book', 'paper', 'notes', 'exam'];
export const UNIT_STATUS = ['complete', 'partial', 'draft'];
export const ORIGIN_KINDS = ['v2', 'v1-migrated', 'manual'];
export const ENTITY_KINDS = ['definition', 'theorem', 'lemma', 'proposition', 'corollary', 'example', 'remark',
  'notation', 'conjecture', 'axiom', 'exercise'];
export const LAYERS = ['core', 'example', 'rigor'];
export const BOX_TONES = ['intuition', 'example', 'observation', 'warning', 'question', 'note', 'summary', 'idea'];
export const BLOCK_TYPES = ['text', 'box', 'statement', 'proof', 'figure', 'question', 'table', 'supplement'];
export const QUESTION_KINDS = ['open', 'truefalse'];

export const RE = {
  sourceId: /^[a-z0-9][a-z0-9-]*$/,
  unitId: /^[a-z0-9][a-z0-9-]*$/,
  nodeId: /^[a-z][a-z0-9._-]*$/,       // entity & page ids (one namespace per source)
  localId: /^[a-z0-9][a-z0-9._-]*$/,   // block & proof-step ids
};

// Page weight above this (chars of default-visible prose) is flagged for review — a warning, never an error.
export const PAGE_WEIGHT_WARN = 2800;

const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
const isStr = (x) => typeof x === 'string';

class Ctx {
  constructor(opts = {}) {
    this.issues = [];
    this.strictKeys = opts.strictKeys !== false;
    this.resolve = opts.resolve || null;   // (ref:{source,id}) => boolean
    this.mdHook = opts.onMd || null;       // (path, src) => void   (e.g. KaTeX check in Node)
  }
  err(path, msg) { this.issues.push({ level: 'error', path, msg }); }
  warn(path, msg) { this.issues.push({ level: 'warn', path, msg }); }
}

function keys(ctx, obj, path, allowed) {
  for (const k of Object.keys(obj)) {
    if (!allowed.includes(k)) {
      if (ctx.strictKeys) ctx.err(`${path}.${k}`, `정의되지 않은 필드 "${k}"`);
      else ctx.warn(`${path}.${k}`, `정의되지 않은 필드 "${k}"`);
    }
  }
}

function reqStr(ctx, obj, key, path, { md = false, empty = false } = {}) {
  const v = obj[key];
  if (!isStr(v)) { ctx.err(`${path}.${key}`, `문자열 필드 "${key}"가 필요합니다`); return; }
  if (!empty && !v.trim()) { ctx.err(`${path}.${key}`, `"${key}"가 비어 있습니다`); return; }
  if (md) checkMd(ctx, v, `${path}.${key}`);
}

function optStr(ctx, obj, key, path, { md = false } = {}) {
  if (obj[key] === undefined) return;
  reqStr(ctx, obj, key, path, { md });
}

function enumField(ctx, obj, key, path, values, { required = true } = {}) {
  const v = obj[key];
  if (v === undefined && !required) return;
  if (!values.includes(v)) ctx.err(`${path}.${key}`, `"${key}"는 ${values.join(' | ')} 중 하나여야 합니다 (받은 값: ${JSON.stringify(v)})`);
}

function idField(ctx, obj, key, path, re, { required = true } = {}) {
  const v = obj[key];
  if (v === undefined && !required) return;
  if (!isStr(v) || !re.test(v)) ctx.err(`${path}.${key}`, `ID 형식 오류: ${JSON.stringify(v)} (${re})`);
}

function checkMd(ctx, src, path) {
  const { refs, errors } = scanMd(src);
  // V1-converted text rendered the same way in V1, so its syntax slips are reported, not blocking.
  for (const e of errors) (ctx.strictKeys ? ctx.err(path, e) : ctx.warn(path, e));
  if (ctx.resolve) {
    for (const r of refs) {
      if (!ctx.resolve(r)) ctx.err(path, `해석되지 않는 참조 [[${r.source ? r.source + ':' : ''}${r.id}]]`);
    }
  }
  if (ctx.mdHook) ctx.mdHook(path, src);
}

function strArray(ctx, obj, key, path, { required = false, re = null } = {}) {
  const v = obj[key];
  if (v === undefined) { if (required) ctx.err(`${path}.${key}`, `배열 필드 "${key}"가 필요합니다`); return []; }
  if (!Array.isArray(v) || !v.every(isStr)) { ctx.err(`${path}.${key}`, `"${key}"는 문자열 배열이어야 합니다`); return []; }
  if (re) v.forEach((x, i) => { if (!re.test(x)) ctx.err(`${path}.${key}[${i}]`, `ID 형식 오류: ${JSON.stringify(x)}`); });
  return v;
}

/* ------------------------------------------------------------------ library / source */

export function validateLibrary(lib) {
  const ctx = new Ctx();
  if (!isObj(lib)) { ctx.err('library', '객체가 아닙니다'); return ctx.issues; }
  keys(ctx, lib, 'library', ['schema', 'sources']);
  if (lib.schema !== SCHEMA.library) ctx.err('library.schema', `schema는 "${SCHEMA.library}"여야 합니다`);
  if (!Array.isArray(lib.sources)) { ctx.err('library.sources', '배열이 필요합니다'); return ctx.issues; }
  const seen = new Set();
  lib.sources.forEach((s, i) => {
    const p = `library.sources[${i}]`;
    if (!isObj(s)) { ctx.err(p, '객체가 아닙니다'); return; }
    keys(ctx, s, p, ['id', 'title', 'authors', 'kind', 'group']);
    idField(ctx, s, 'id', p, RE.sourceId);
    if (seen.has(s.id)) ctx.err(`${p}.id`, `중복 source ID ${s.id}`);
    seen.add(s.id);
    reqStr(ctx, s, 'title', p);
    strArray(ctx, s, 'authors', p);
    enumField(ctx, s, 'kind', p, SOURCE_KINDS);
    optStr(ctx, s, 'group', p);
  });
  return ctx.issues;
}

export function validateSource(src) {
  const ctx = new Ctx();
  const p = 'source';
  if (!isObj(src)) { ctx.err(p, '객체가 아닙니다'); return ctx.issues; }
  keys(ctx, src, p, ['schema', 'id', 'title', 'authors', 'kind', 'edition', 'fields', 'lang', 'units', 'legacy']);
  if (src.schema !== SCHEMA.source) ctx.err(`${p}.schema`, `schema는 "${SCHEMA.source}"여야 합니다`);
  idField(ctx, src, 'id', p, RE.sourceId);
  reqStr(ctx, src, 'title', p);
  strArray(ctx, src, 'authors', p);
  enumField(ctx, src, 'kind', p, SOURCE_KINDS);
  optStr(ctx, src, 'edition', p);
  strArray(ctx, src, 'fields', p);
  optStr(ctx, src, 'lang', p);
  if (!Array.isArray(src.units)) { ctx.err(`${p}.units`, '배열이 필요합니다'); return ctx.issues; }
  const seen = new Set();
  src.units.forEach((u, i) => {
    const up = `${p}.units[${i}]`;
    if (!isObj(u)) { ctx.err(up, '객체가 아닙니다'); return; }
    keys(ctx, u, up, ['id', 'title', 'file', 'status', 'keyAs', 'archived']);
    // keyAs: an archived unit keeps the progress/ink keys of the unit id it was published under
    if (u.keyAs !== undefined) idField(ctx, u, 'keyAs', up, RE.unitId);
    if (u.archived !== undefined && typeof u.archived !== 'boolean') ctx.err(`${up}.archived`, 'true/false여야 합니다');
    idField(ctx, u, 'id', up, RE.unitId);
    if (seen.has(u.id)) ctx.err(`${up}.id`, `중복 unit ID ${u.id}`);
    seen.add(u.id);
    reqStr(ctx, u, 'title', up);
    reqStr(ctx, u, 'file', up);
    if (isStr(u.file) && !/^[a-z0-9][a-z0-9._-]*\.json$/.test(u.file)) ctx.err(`${up}.file`, `파일명은 ASCII 소문자 .json이어야 합니다`);
    enumField(ctx, u, 'status', up, UNIT_STATUS);
  });
  return ctx.issues;
}

/* ------------------------------------------------------------------ unit */

// ids defined by one unit (entities + pages) and the step ids per entity.
export function unitIds(unit) {
  const ids = new Map();   // id -> { type: 'entity'|'page', node }
  const steps = new Map(); // entityId -> Set(stepIds)
  for (const e of (unit && unit.entities) || []) {
    if (e && isStr(e.id)) {
      ids.set(e.id, { type: 'entity', node: e });
      steps.set(e.id, new Set(((e.proof && e.proof.steps) || []).map(s => s && s.id)));
    }
  }
  for (const part of (unit && unit.parts) || []) {
    for (const pg of (part && part.pages) || []) if (pg && isStr(pg.id)) ids.set(pg.id, { type: 'page', node: pg });
  }
  return { ids, steps };
}

/**
 * opts.resolve(ref) -> boolean     resolves [[refs]]; default: ids inside this unit only
 * opts.entityOf(id) -> entity|null  looks up entities for statement/proof blocks (cross-unit); default: this unit
 * opts.onMd(path, src)             hook for every narrative string (KaTeX checks)
 */
export function validateUnit(unit, opts = {}) {
  const origin = unit && unit.origin && unit.origin.kind;
  const legacy = origin === 'v1-migrated';
  const local = unitIds(unit);
  const ctx = new Ctx({
    strictKeys: !legacy,
    resolve: opts.resolve || ((r) => !r.source && local.ids.has(r.id)),
    onMd: opts.onMd,
  });
  const entityOf = opts.entityOf || ((id) => { const x = local.ids.get(id); return x && x.type === 'entity' ? x.node : null; });
  const p = 'unit';
  if (!isObj(unit)) { ctx.err(p, '객체가 아닙니다'); return ctx.issues; }

  keys(ctx, unit, p, ['schema', 'id', 'source', 'title', 'summary', 'origin', 'covers', 'entities', 'parts', 'legacy']);
  if (unit.schema !== SCHEMA.unit) ctx.err(`${p}.schema`, `schema는 "${SCHEMA.unit}"여야 합니다`);
  idField(ctx, unit, 'id', p, RE.unitId);
  idField(ctx, unit, 'source', p, RE.sourceId);
  reqStr(ctx, unit, 'title', p, { md: true });
  optStr(ctx, unit, 'summary', p, { md: true });

  if (!isObj(unit.origin)) ctx.err(`${p}.origin`, 'origin 객체가 필요합니다');
  else {
    keys(ctx, unit.origin, `${p}.origin`, ['kind', 'createdAt', 'reviewedAt', 'engine', 'reviewer', 'notes', 'v1']);
    enumField(ctx, unit.origin, 'kind', `${p}.origin`, ORIGIN_KINDS);
  }
  if (unit.covers !== undefined) {
    if (!Array.isArray(unit.covers)) ctx.err(`${p}.covers`, '배열이어야 합니다');
    else unit.covers.forEach((c, i) => {
      const cp = `${p}.covers[${i}]`;
      if (!isObj(c)) { ctx.err(cp, '객체가 아닙니다'); return; }
      keys(ctx, c, cp, ['loc', 'pages']);
      reqStr(ctx, c, 'loc', cp);
      if (c.pages !== undefined && !(Array.isArray(c.pages) && c.pages.length === 2 && c.pages.every(Number.isInteger)))
        ctx.err(`${cp}.pages`, '[시작쪽, 끝쪽] 정수 쌍이어야 합니다');
    });
  }

  // ---- entities
  const seen = new Map();
  const claim = (id, path) => {
    if (!isStr(id)) return;
    if (seen.has(id)) ctx.err(path, `중복 ID "${id}" (먼저 정의된 곳: ${seen.get(id)})`);
    else seen.set(id, path);
  };
  if (!Array.isArray(unit.entities)) ctx.err(`${p}.entities`, '배열이 필요합니다(없으면 [])');
  const entities = Array.isArray(unit.entities) ? unit.entities : [];
  entities.forEach((e, i) => validateEntity(ctx, e, `${p}.entities[${i}]`, claim));

  // ---- parts/pages
  if (!Array.isArray(unit.parts) || !unit.parts.length) { ctx.err(`${p}.parts`, '비어 있지 않은 배열이 필요합니다'); return ctx.issues; }
  const partIds = new Set();
  const covered = new Set();
  unit.parts.forEach((part, i) => {
    const pp = `${p}.parts[${i}]`;
    if (!isObj(part)) { ctx.err(pp, '객체가 아닙니다'); return; }
    keys(ctx, part, pp, ['id', 'title', 'summary', 'pages']);
    idField(ctx, part, 'id', pp, RE.nodeId);
    if (partIds.has(part.id)) ctx.err(`${pp}.id`, `중복 part ID ${part.id}`);
    partIds.add(part.id);
    reqStr(ctx, part, 'title', pp, { md: true });
    optStr(ctx, part, 'summary', pp, { md: true });
    if (!Array.isArray(part.pages) || !part.pages.length) { ctx.err(`${pp}.pages`, '비어 있지 않은 배열이 필요합니다'); return; }
    part.pages.forEach((pg, j) => validatePage(ctx, pg, `${pp}.pages[${j}]`, claim, entityOf, covered, legacy));
  });

  // ---- coverage (warnings)
  for (const e of entities) {
    if (e && isStr(e.id) && !covered.has(e.id)) ctx.warn(`${p}.entities[${e.id}]`, `어느 페이지에서도 다루지 않는 entity`);
  }
  return ctx.issues;
}

function validateEntity(ctx, e, path, claim) {
  if (!isObj(e)) { ctx.err(path, '객체가 아닙니다'); return; }
  keys(ctx, e, path, ['id', 'kind', 'label', 'name', 'statement', 'proof', 'uses', 'source', 'notes', 'review']);
  idField(ctx, e, 'id', path, RE.nodeId);
  claim(e.id, `${path}.id`);
  enumField(ctx, e, 'kind', path, ENTITY_KINDS);
  optStr(ctx, e, 'label', path, { md: true });
  optStr(ctx, e, 'name', path, { md: true });
  reqStr(ctx, e, 'statement', path, { md: true });
  optStr(ctx, e, 'notes', path, { md: true });
  strArray(ctx, e, 'uses', path, { re: RE.nodeId }).forEach((u, i) => {
    if (ctx.resolve && !ctx.resolve({ source: null, id: u })) ctx.err(`${path}.uses[${i}]`, `해석되지 않는 의존 ${u}`);
  });
  if (e.source !== undefined) {
    if (!isObj(e.source)) ctx.err(`${path}.source`, '객체여야 합니다');
    else {
      keys(ctx, e.source, `${path}.source`, ['loc', 'page']);
      optStr(ctx, e.source, 'loc', `${path}.source`);
      if (e.source.page !== undefined && !Number.isInteger(e.source.page)) ctx.err(`${path}.source.page`, '정수여야 합니다');
    }
  }
  if (e.review !== undefined && !isObj(e.review)) ctx.err(`${path}.review`, '객체여야 합니다');
  if (e.proof !== undefined) {
    const pp = `${path}.proof`;
    if (!isObj(e.proof)) { ctx.err(pp, '객체여야 합니다'); return; }
    keys(ctx, e.proof, pp, ['steps']);
    validateSteps(ctx, e.proof.steps, `${pp}.steps`, { requireIds: true });
  }
}

function validateSteps(ctx, steps, path, { requireIds }) {
  if (!Array.isArray(steps) || !steps.length) { ctx.err(path, '비어 있지 않은 단계 배열이 필요합니다'); return; }
  const ids = new Set();
  steps.forEach((s, i) => {
    const sp = `${path}[${i}]`;
    if (!isObj(s)) { ctx.err(sp, '객체({id, md, why?})여야 합니다'); return; }
    keys(ctx, s, sp, ['id', 'md', 'why']);
    idField(ctx, s, 'id', sp, RE.localId, { required: requireIds });
    if (isStr(s.id)) { if (ids.has(s.id)) ctx.err(`${sp}.id`, `중복 step ID ${s.id}`); ids.add(s.id); }
    reqStr(ctx, s, 'md', sp, { md: true });
    optStr(ctx, s, 'why', sp, { md: true });
  });
}

function validatePage(ctx, pg, path, claim, entityOf, covered, legacy) {
  if (!isObj(pg)) { ctx.err(path, '객체가 아닙니다'); return; }
  keys(ctx, pg, path, ['id', 'title', 'goal', 'takeaway', 'layer', 'about', 'blocks', 'legacy']);
  idField(ctx, pg, 'id', path, RE.nodeId);
  claim(pg.id, `${path}.id`);
  reqStr(ctx, pg, 'title', path, { md: true });
  optStr(ctx, pg, 'goal', path, { md: true });
  optStr(ctx, pg, 'takeaway', path, { md: true });
  enumField(ctx, pg, 'layer', path, LAYERS, { required: false });
  const about = strArray(ctx, pg, 'about', path, { re: RE.nodeId });
  about.forEach((id, i) => {
    if (!entityOf(id)) ctx.err(`${path}.about[${i}]`, `존재하지 않는 entity ${id}`);
    covered.add(id);
  });
  if (!legacy) {
    if (pg.takeaway === undefined) ctx.warn(path, 'takeaway가 없습니다(복습 요약에 빈칸으로 보입니다)');
    if (pg.goal === undefined) ctx.warn(path, 'goal이 없습니다(튜터 맥락이 약해집니다)');
  }
  if (!Array.isArray(pg.blocks) || !pg.blocks.length) { ctx.err(`${path}.blocks`, '비어 있지 않은 배열이 필요합니다'); return; }
  const bids = new Set();
  pg.blocks.forEach((b, i) => {
    const bp = `${path}.blocks[${i}]`;
    if (isObj(b) && b.id !== undefined) {
      idField(ctx, b, 'id', bp, RE.localId);
      if (bids.has(b.id)) ctx.err(`${bp}.id`, `중복 block ID ${b.id}`);
      bids.add(b.id);
    }
    validateBlock(ctx, b, bp, entityOf, covered, legacy);
  });
  if (!legacy) {
    const w = pageWeight(pg);
    if (w > PAGE_WEIGHT_WARN) ctx.warn(path, `페이지가 무겁습니다(기본 표시 서술 약 ${w}자 > ${PAGE_WEIGHT_WARN}). 사고 단계를 나눌지 검토`);
  }
}

const BLOCK_KEYS = {
  text: ['md'],
  box: ['tone', 'title', 'md', 'collapsed', 'waypoint'],
  statement: ['ref', 'show'],
  proof: ['ref', 'steps', 'notes', 'figs', 'title'],
  figure: ['viz', 'caption', 'explains'],
  question: ['kind', 'prompt', 'hint', 'answer', 'key'],
  table: ['head', 'rows', 'caption'],
  supplement: ['origin', 'status', 'md', 'question', 'createdAt', 'by'],
};

function validateBlock(ctx, b, path, entityOf, covered, legacy) {
  if (!isObj(b)) { ctx.err(path, '객체가 아닙니다'); return; }
  if (!BLOCK_TYPES.includes(b.type)) { ctx.err(`${path}.type`, `알 수 없는 블록 타입 ${JSON.stringify(b.type)} (${BLOCK_TYPES.join(', ')})`); return; }
  keys(ctx, b, path, ['type', 'id', 'layer'].concat(BLOCK_KEYS[b.type]));
  enumField(ctx, b, 'layer', path, LAYERS, { required: false });
  switch (b.type) {
    case 'text':
      reqStr(ctx, b, 'md', path, { md: true });
      break;
    case 'box':
      enumField(ctx, b, 'tone', path, BOX_TONES);
      optStr(ctx, b, 'waypoint', path);
      optStr(ctx, b, 'title', path, { md: true });
      reqStr(ctx, b, 'md', path, { md: true });
      if (b.collapsed !== undefined && typeof b.collapsed !== 'boolean') ctx.err(`${path}.collapsed`, 'boolean이어야 합니다');
      if (b.collapsed && !isStr(b.title)) ctx.err(`${path}.title`, 'collapsed 상자에는 title이 필요합니다');
      break;
    case 'statement': {
      idField(ctx, b, 'ref', path, RE.nodeId);
      enumField(ctx, b, 'show', path, ['statement', 'full'], { required: false });
      if (isStr(b.ref)) { if (!entityOf(b.ref)) ctx.err(`${path}.ref`, `존재하지 않는 entity ${b.ref}`); covered.add(b.ref); }
      break;
    }
    case 'proof': {
      optStr(ctx, b, 'title', path, { md: true });
      if (b.ref !== undefined) {
        idField(ctx, b, 'ref', path, RE.nodeId);
        const ent = isStr(b.ref) ? entityOf(b.ref) : null;
        if (isStr(b.ref)) covered.add(b.ref);
        if (!ent) { ctx.err(`${path}.ref`, `존재하지 않는 entity ${b.ref}`); break; }
        const have = new Set(((ent.proof && ent.proof.steps) || []).map(s => s.id));
        if (!have.size) ctx.err(`${path}.ref`, `entity ${b.ref}에 증명 단계가 없습니다`);
        strArray(ctx, b, 'steps', path).forEach((sid, i) => {
          if (!have.has(sid)) ctx.err(`${path}.steps[${i}]`, `entity ${b.ref}에 step "${sid}"가 없습니다`);
        });
        if (b.notes !== undefined) {
          if (!isObj(b.notes)) ctx.err(`${path}.notes`, '{stepId: md} 객체여야 합니다');
          else for (const [sid, v] of Object.entries(b.notes)) {
            if (!have.has(sid)) ctx.err(`${path}.notes.${sid}`, `entity ${b.ref}에 step "${sid}"가 없습니다`);
            if (!isStr(v)) ctx.err(`${path}.notes.${sid}`, '문자열이어야 합니다'); else checkMd(ctx, v, `${path}.notes.${sid}`);
          }
        }
        if (b.figs !== undefined) {
          if (!isObj(b.figs)) ctx.err(`${path}.figs`, '{stepId: {viz, caption?}} 객체여야 합니다');
          else for (const [sid, f] of Object.entries(b.figs)) {
            const fp = `${path}.figs.${sid}`;
            if (!have.has(sid)) ctx.err(fp, `entity ${b.ref}에 step "${sid}"가 없습니다`);
            if (!isObj(f)) { ctx.err(fp, '{viz, caption?} 객체여야 합니다'); continue; }
            keys(ctx, f, fp, ['viz', 'caption']);
            optStr(ctx, f, 'caption', fp, { md: true });
            for (const x of validateViz(f.viz, { path: `${fp}.viz`, strict: !legacy })) ctx.issues.push(x);
          }
        }
      } else {
        validateSteps(ctx, b.steps, `${path}.steps`, { requireIds: false });
        if (b.notes !== undefined) ctx.err(`${path}.notes`, 'notes는 ref가 있는 proof에서만 씁니다');
        if (b.figs !== undefined) ctx.err(`${path}.figs`, 'figs는 ref가 있는 proof에서만 씁니다');
      }
      break;
    }
    case 'figure': {
      optStr(ctx, b, 'caption', path, { md: true });
      if (legacy) optStr(ctx, b, 'explains', path, { md: true });
      else reqStr(ctx, b, 'explains', path, { md: true });
      const vi = validateViz(b.viz, { path: `${path}.viz`, strict: !legacy });
      for (const x of vi) ctx.issues.push(x);
      break;
    }
    case 'question': {
      enumField(ctx, b, 'kind', path, QUESTION_KINDS);
      reqStr(ctx, b, 'prompt', path, { md: true });
      optStr(ctx, b, 'hint', path, { md: true });
      reqStr(ctx, b, 'answer', path, { md: true });
      if (b.kind === 'truefalse') enumField(ctx, b, 'key', path, ['O', 'X']);
      else if (b.key !== undefined) ctx.err(`${path}.key`, 'key는 truefalse 문제에서만 씁니다');
      break;
    }
    case 'table': {
      optStr(ctx, b, 'caption', path, { md: true });
      if (b.head !== undefined) {
        if (!Array.isArray(b.head) || !b.head.every(isStr)) ctx.err(`${path}.head`, '문자열 배열이어야 합니다');
        else b.head.forEach((c, i) => checkMd(ctx, c, `${path}.head[${i}]`));
      }
      if (!Array.isArray(b.rows) || !b.rows.length) { ctx.err(`${path}.rows`, '비어 있지 않은 2차원 배열이 필요합니다'); break; }
      b.rows.forEach((r, i) => {
        if (!Array.isArray(r) || !r.every(isStr)) { ctx.err(`${path}.rows[${i}]`, '문자열 배열이어야 합니다'); return; }
        r.forEach((c, j) => checkMd(ctx, c, `${path}.rows[${i}][${j}]`));
      });
      break;
    }
    case 'supplement': {
      enumField(ctx, b, 'origin', path, ['tutor', 'editor']);
      enumField(ctx, b, 'status', path, ['unverified', 'verified']);
      reqStr(ctx, b, 'md', path, { md: true });
      optStr(ctx, b, 'question', path, { md: true });
      optStr(ctx, b, 'createdAt', path);
      optStr(ctx, b, 'by', path);
      break;
    }
  }
}

/* ------------------------------------------------------------------ helpers shared with the viewer & tools */

// Approximate reading load of a page: prose that is visible by default in "study" mode.
export function pageWeight(pg) {
  let n = 0;
  for (const b of (pg && pg.blocks) || []) {
    if (!b || b.layer === 'rigor' || b.collapsed) continue;
    for (const k of ['md', 'title', 'prompt', 'caption', 'explains']) if (isStr(b[k])) n += b[k].length;
    if (Array.isArray(b.steps)) for (const s of b.steps) if (s && isStr(s.md)) n += s.md.length;
    if (isObj(b.notes)) for (const v of Object.values(b.notes)) if (isStr(v)) n += v.length;
    if (Array.isArray(b.rows)) for (const r of b.rows) if (Array.isArray(r)) for (const c of r) if (isStr(c)) n += c.length;
  }
  return n;
}

// Visit every narrative string in a unit: fn(path, src).
export function forEachMd(unit, fn) {
  const v = (path, s) => { if (isStr(s)) fn(path, s); };
  v('unit.title', unit.title); v('unit.summary', unit.summary);
  (unit.entities || []).forEach((e, i) => {
    const p = `unit.entities[${i}]`;
    ['label', 'name', 'statement', 'notes'].forEach(k => v(`${p}.${k}`, e[k]));
    ((e.proof && e.proof.steps) || []).forEach((s, j) => { v(`${p}.proof.steps[${j}].md`, s.md); v(`${p}.proof.steps[${j}].why`, s.why); });
  });
  (unit.parts || []).forEach((part, i) => {
    const pp = `unit.parts[${i}]`;
    v(`${pp}.title`, part.title); v(`${pp}.summary`, part.summary);
    (part.pages || []).forEach((pg, j) => {
      const gp = `${pp}.pages[${j}]`;
      ['title', 'goal', 'takeaway'].forEach(k => v(`${gp}.${k}`, pg[k]));
      (pg.blocks || []).forEach((b, k) => {
        const bp = `${gp}.blocks[${k}]`;
        ['md', 'title', 'caption', 'explains', 'prompt', 'hint', 'answer', 'question'].forEach(f => v(`${bp}.${f}`, b[f]));
        if (Array.isArray(b.steps)) b.steps.forEach((s, m) => { if (isObj(s)) { v(`${bp}.steps[${m}].md`, s.md); v(`${bp}.steps[${m}].why`, s.why); } });
        if (isObj(b.notes)) for (const [sid, t] of Object.entries(b.notes)) v(`${bp}.notes.${sid}`, t);
        if (Array.isArray(b.head)) b.head.forEach((c, m) => v(`${bp}.head[${m}]`, c));
        if (Array.isArray(b.rows)) b.rows.forEach((r, m) => Array.isArray(r) && r.forEach((c, q) => v(`${bp}.rows[${m}][${q}]`, c)));
      });
    });
  });
}

// Short plain summary of an entity for index/peek (keeps LaTeX as-is).
function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

// Build content/<source>/index.json from a source and its loaded units.
export function buildIndex(source, units) {
  const idx = { schema: SCHEMA.index, source: source.id, entities: {}, pages: {} };
  for (const unit of units) {
    const pageOfEntity = new Map();
    for (const part of unit.parts || []) for (const pg of part.pages || []) {
      idx.pages[pg.id] = { unit: unit.id, title: pg.title };
      for (const id of pg.about || []) if (!pageOfEntity.has(id)) pageOfEntity.set(id, pg.id);
      for (const b of pg.blocks || []) if (b.type === 'statement' && !pageOfEntity.has(b.ref)) pageOfEntity.set(b.ref, pg.id);
    }
    for (const e of unit.entities || []) {
      const rec = { unit: unit.id, kind: e.kind, statement: clip(e.statement, 1200) };
      if (e.label) rec.label = e.label;
      if (e.name) rec.name = e.name;
      if (pageOfEntity.has(e.id)) rec.page = pageOfEntity.get(e.id);
      idx.entities[e.id] = rec;
    }
  }
  return idx;
}

export function summarize(issues) {
  const errors = issues.filter(i => i.level === 'error').length;
  return { errors, warnings: issues.length - errors };
}
