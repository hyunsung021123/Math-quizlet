// Content loading (content/library.json → source.json → unit / index.json) and [[ref]] resolution.
const BASE = 'content/';
const cache = new Map();

async function fetchJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url, { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error(`HTTP ${r.status} — ${url}`);
    return r.json();
  });
  cache.set(url, p);
  p.catch(() => cache.delete(url));
  return p;
}

export const loadLibrary = () => fetchJSON(BASE + 'library.json');
export const loadSource = (sid) => fetchJSON(`${BASE}${sid}/source.json`);
export const loadIndex = (sid) => fetchJSON(`${BASE}${sid}/index.json`).catch(() => ({ entities: {}, pages: {} }));

export async function loadUnit(sid, uid) {
  const src = await loadSource(sid);
  const meta = src.units.find(u => u.id === uid);
  if (!meta) throw new Error(`단원을 찾을 수 없습니다: ${sid}/${uid}`);
  return fetchJSON(`${BASE}${sid}/${meta.file}`);
}

// Synchronous lookups need the indexes already loaded; keep the resolved ones here.
const indexes = new Map();
export async function ensureIndex(sid) {
  if (!indexes.has(sid)) indexes.set(sid, await loadIndex(sid));
  return indexes.get(sid);
}
export const indexOf = (sid) => indexes.get(sid) || null;

/**
 * Flat, ordered view of a unit's pages — the navigation backbone.
 * @returns [{ page, part, partIndex, pageIndex, i }]
 */
export function flatten(unit) {
  const out = [];
  unit.parts.forEach((part, partIndex) => part.pages.forEach((page, pageIndex) => {
    out.push({ page, part, partIndex, pageIndex, i: out.length });
  }));
  return out;
}

/**
 * Resolve a [[ref]] from inside (sid, unit).
 * -> { kind: 'entity'|'page', sid, unit: unitId, page: pageId|null, entity: {...}|null, title } | null
 */
export function resolveRef(ref, sid, unit) {
  const target = ref.source || sid;
  if (target === sid && unit) {
    const e = (unit.entities || []).find(x => x.id === ref.id);
    if (e) {
      const pg = pageForEntity(unit, e.id);
      return { kind: 'entity', sid, unit: unit.id, page: pg, entity: e, title: entityTitle(e) };
    }
    for (const part of unit.parts) for (const pg of part.pages) {
      if (pg.id === ref.id) return { kind: 'page', sid, unit: unit.id, page: pg.id, entity: null, title: pg.title };
    }
  }
  const idx = indexOf(target);
  if (!idx) return null;
  const e = idx.entities[ref.id];
  if (e) return { kind: 'entity', sid: target, unit: e.unit, page: e.page || null, entity: Object.assign({ id: ref.id }, e), title: entityTitle(e) || ref.id };
  const p = idx.pages[ref.id];
  if (p) return { kind: 'page', sid: target, unit: p.unit, page: ref.id, entity: null, title: p.title };
  return null;
}

export function pageForEntity(unit, eid) {
  let fallback = null;
  for (const part of unit.parts) for (const pg of part.pages) {
    if ((pg.about || []).includes(eid)) return pg.id;
    if (!fallback && (pg.blocks || []).some(b => (b.type === 'statement' || b.type === 'proof') && b.ref === eid)) fallback = pg.id;
  }
  return fallback;
}

export function entityTitle(e) {
  if (!e) return '';
  if (e.label && e.name) return `${e.label} (${e.name})`;
  return e.label || e.name || e.id || '';
}

export const KIND_KO = {
  definition: '정의', theorem: '정리', lemma: '보조정리', proposition: '명제', corollary: '따름정리',
  example: '예', remark: '참고', notation: '표기', conjecture: '추측', axiom: '공리', exercise: '연습문제',
};
export const KIND_CLASS = {
  definition: 'def', theorem: 'thm', lemma: 'lem', proposition: 'prop', corollary: 'cor',
  example: 'ex', remark: 'rem', notation: 'rem', conjecture: 'thm', axiom: 'def', exercise: 'ex',
};
