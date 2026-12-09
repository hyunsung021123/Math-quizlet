// Local persistence. Everything the learner produces lives here first; sync.js mirrors the shareable part.
// Keys are namespaced "mq2." so V1 data (pdl_*) stays readable for the one-time migration in legacy.js.
import { STATE_SCHEMA, INK_SCHEMA } from '../../shared/sync-merge.js';

const NS = 'mq2.';
const listeners = new Set();

export function read(key, def) {
  try { const v = localStorage.getItem(NS + key); return v == null ? def : JSON.parse(v); }
  catch { return def; }
}
export function write(key, val) {
  try { localStorage.setItem(NS + key, JSON.stringify(val)); } catch { /* storage full / private mode */ }
}

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(kind, detail) { for (const fn of listeners) { try { fn(kind, detail); } catch (e) { console.error(e); } } }

export const pageKey = (source, unit, page) => `${source}/${unit}/${page}`;

/* ---------- synced study state (progress, last position, supplements) ---------- */

export function getState() {
  const s = read('state', null);
  return s && s.schema === STATE_SCHEMA ? s : { schema: STATE_SCHEMA, progress: {}, lastPos: null, supplements: {}, updatedAt: new Date(0).toISOString() };
}
export function setState(s, { silent = false } = {}) {
  write('state', s);
  if (!silent) emit('state');
}
function touch(mut) {
  const s = getState();
  mut(s);
  s.updatedAt = new Date().toISOString();
  setState(s);
}

export function getProgress(key) { return getState().progress[key] || null; }
export function updateProgress(key, patch) {
  touch(s => { s.progress[key] = Object.assign({}, s.progress[key], patch, { t: Date.now() }); });
}
export function setLastPos(pos) {
  // last position changes on every page turn; write it without emitting a sync-worthy change event storm
  const s = getState();
  s.lastPos = Object.assign({}, pos, { t: Date.now() });
  setState(s, { silent: true });
  emit('lastPos');
}
export function getLastPos() { return getState().lastPos; }

export function getSupplements(key) {
  const m = getState().supplements[key] || {};
  return Object.entries(m).filter(([, v]) => !v.deleted).map(([id, v]) => Object.assign({ id }, v))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}
export function addSupplement(key, supp) {
  const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  touch(s => {
    s.supplements[key] = s.supplements[key] || {};
    s.supplements[key][id] = Object.assign({ createdAt: new Date().toISOString(), origin: 'tutor', status: 'unverified' }, supp, { t: Date.now() });
  });
  return id;
}
export function removeSupplement(key, id) {
  touch(s => {
    if (s.supplements[key] && s.supplements[key][id]) s.supplements[key][id] = { deleted: true, t: Date.now() };
  });
}

/* ---------- preferences (device-local) ---------- */
export function getPrefs() { return Object.assign({ depth: 'study' }, read('prefs', {})); }
export function setPref(k, v) { const p = getPrefs(); p[k] = v; write('prefs', p); emit('prefs', { k, v }); }

/* ---------- ink, one document per unit (synced as its own file) ---------- */
export function getInk(source, unit) {
  const d = read(`ink.${source}__${unit}`, null);
  return d && d.schema === INK_SCHEMA ? d : { schema: INK_SCHEMA, pages: {} };
}
export function setInk(source, unit, doc, { silent = false } = {}) {
  write(`ink.${source}__${unit}`, doc);
  if (!silent) emit('ink', { source, unit });
}
export function getPageStrokes(source, unit, page) {
  const p = getInk(source, unit).pages[page];
  return (p && p.strokes) || [];
}
export function setPageStrokes(source, unit, page, strokes) {
  const d = getInk(source, unit);
  d.pages[page] = { t: Date.now(), strokes };
  setInk(source, unit, d);
}

/* ---------- tutor threads (device-local, can grow) ---------- */
export function getThread(key) { return read(`thread.${key}`, []); }
export function setThread(key, msgs) { write(`thread.${key}`, msgs.slice(-40)); }
