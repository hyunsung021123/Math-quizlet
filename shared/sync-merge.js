// shared/sync-merge.js — how two devices' study state is combined (docs/v2/DESIGN.md §4 동기화).
//
// V1 overwrote the local state with the remote file on boot, so whichever device saved last silently
// erased the other's checks. V2 merges item by item; every item carries `t` (ms timestamp of its last change)
// and the newer one wins. Deletions are kept as tombstones (`deleted: true`) so they propagate too.
//
// State document (state/v2.json on the progress-state branch):
//   { schema: 'mq/state@2', progress: { [pageKey]: {t, seen?, ok?, flag?, qa?} },
//     lastPos: {t, source, unit, page} | null,
//     supplements: { [pageKey]: { [suppId]: {t, after, md, question?, origin, status, createdAt, deleted?} } },
//     updatedAt }
// Ink (state/ink/<source>__<unit>.json): { schema: 'mq/ink@2', pages: { [pageId]: {t, strokes: [...] } } }

export const STATE_SCHEMA = 'mq/state@2';
export const INK_SCHEMA = 'mq/ink@2';

const t = (x) => (x && typeof x.t === 'number' ? x.t : 0);

// { key: {t,...} } — newer entry per key wins; ties keep local.
export function mergeByT(local = {}, remote = {}) {
  const out = Object.assign({}, local);
  for (const [k, rv] of Object.entries(remote || {})) {
    if (!(k in out) || t(rv) > t(out[k])) out[k] = rv;
  }
  return out;
}

export function mergeSupplements(local = {}, remote = {}) {
  const out = {};
  const keys = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);
  for (const k of keys) out[k] = mergeByT((local || {})[k], (remote || {})[k]);
  return out;
}

export function mergeState(local, remote) {
  const L = local || {}, R = remote || {};
  return {
    schema: STATE_SCHEMA,
    progress: mergeByT(L.progress, R.progress),
    lastPos: t(R.lastPos) > t(L.lastPos) ? R.lastPos : (L.lastPos || R.lastPos || null),
    supplements: mergeSupplements(L.supplements, R.supplements),
    updatedAt: new Date(Math.max(Date.parse(L.updatedAt || 0) || 0, Date.parse(R.updatedAt || 0) || 0, 0)).toISOString(),
  };
}

export function mergeInk(local, remote) {
  return { schema: INK_SCHEMA, pages: mergeByT((local || {}).pages, (remote || {}).pages) };
}

// true if `merged` contains anything `base` does not (decides whether a push is needed)
export function differs(a, b) {
  return JSON.stringify(a) !== JSON.stringify(b);
}
