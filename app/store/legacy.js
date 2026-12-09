// One-time move of V1 browser data (pdl_* keys) onto V2's stable page ids.
// V1 keyed everything by (topic, "sec<i>:<card>"); migrated V2 pages carry `legacy.key` with that same card key,
// and each migrated unit carries `legacy.topic`. Runs lazily when such a unit is first opened on this device.
import * as local from './local.js';

const V1_INK = 'pdl_ink_v2', V1_DONE = 'pdl_completed_v1', V1_POS = 'pdl_lastpos_v1';

function v1(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }

export function migrateUnitOnce(sourceId, unit, keyUid = unit.id) {
  const topic = unit.legacy && unit.legacy.topic;
  if (!topic) return;
  const done = local.read('v1done', {});
  if (done[topic]) return;

  const byKey = new Map();
  const partOfPage = new Map();
  unit.parts.forEach((part, pi) => part.pages.forEach(pg => {
    if (pg.legacy && pg.legacy.key) byKey.set(pg.legacy.key, pg.id);
    partOfPage.set(pg.id, pi);
  }));

  // handwriting
  const inkAll = v1(V1_INK);
  const ink = inkAll && inkAll[topic];
  if (ink) {
    const doc = local.getInk(sourceId, keyUid);
    let n = 0;
    for (const [k, strokes] of Object.entries(ink)) {
      const pid = byKey.get(k);
      if (pid && Array.isArray(strokes) && strokes.length && !(doc.pages[pid] && doc.pages[pid].strokes.length)) {
        doc.pages[pid] = { t: Date.now(), strokes };
        n++;
      }
    }
    if (n) local.setInk(sourceId, keyUid, doc);
  }

  // section completion checks -> "이해함" on every page of that part
  const compAll = v1(V1_DONE);
  const comp = compAll && compAll[topic];
  if (comp) {
    for (const k of Object.keys(comp)) {
      let pi = null;
      if (k.startsWith('section:')) pi = +k.split(':')[1];
      else if (k === 'review') pi = unit.parts.findIndex(p => /-review$/.test(p.id));
      if (pi == null || pi < 0 || !unit.parts[pi]) continue;
      for (const pg of unit.parts[pi].pages) {
        const key = local.pageKey(sourceId, keyUid, pg.id);
        if (!local.getProgress(key)) local.updateProgress(key, { seen: true, ok: true });
      }
    }
  }

  done[topic] = new Date().toISOString();
  local.write('v1done', done);
}

// V1 "last card" -> { topic, key } so boot can reopen the same spot once.
export function v1LastPos() {
  const p = v1(V1_POS);
  if (!p || !p.topicId || !p.view) return null;
  const key = p.view.type === 'review' ? `review:${p.cardIndex || 0}` : `sec${p.view.index || 0}:${p.cardIndex || 0}`;
  return { topic: p.topicId, key };
}
