// Cross-device sync through the GitHub Contents API (progress-state branch of this public repo).
// Reading needs no token; writing needs a fine-grained PAT (Contents: read & write on this repo only),
// kept in this browser's localStorage and sent only to api.github.com.
//
//   state/v2.json                    progress, last position, supplements   (merged item by item)
//   state/ink/<source>__<unit>.json  handwriting of one unit                (merged page by page)
import * as local from './local.js';
import { mergeState, mergeInk, differs } from '../../shared/sync-merge.js';

const OWNER = 'hyunsung021123', REPO = 'Math-quizlet', BRANCH = 'progress-state';
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/`;
const STATE_PATH = 'state/v2.json';
const inkPath = (s, u) => `state/ink/${s}__${u}.json`;

const shas = new Map();      // path -> sha of the remote version we last saw
const timers = new Map();
let status = 'idle';         // idle | ok | err | off
const statusListeners = new Set();

export const getToken = () => local.read('gh_token', '') || '';
export function setToken(tok) { local.write('gh_token', tok || ''); setStatus(tok ? 'idle' : 'off'); }
export function onStatus(fn) { statusListeners.add(fn); fn(status); }
function setStatus(s) { status = s; for (const fn of statusListeners) fn(s); }

const b64enc = (str) => btoa(unescape(encodeURIComponent(str)));
const b64dec = (str) => decodeURIComponent(escape(atob(str.replace(/\n/g, ''))));

function headers(json) {
  const h = { Accept: 'application/vnd.github+json' };
  const tok = getToken();
  if (tok) h.Authorization = 'Bearer ' + tok;
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

// -> { data, sha } | null (404)
async function getFile(path) {
  const res = await fetch(`${API}${path}?ref=${BRANCH}`, { headers: headers(), cache: 'no-store' });
  if (res.status === 404) { shas.delete(path); return null; }
  if (!res.ok) throw new Error('GitHub ' + res.status);
  const j = await res.json();
  shas.set(path, j.sha);
  let text;
  if (j.content) text = b64dec(j.content);
  else {   // > 1 MB: the JSON API omits content; fetch the raw blob
    const raw = await fetch(`${API}${path}?ref=${BRANCH}`, { headers: Object.assign(headers(), { Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' });
    text = await raw.text();
  }
  return { data: JSON.parse(text), sha: j.sha };
}

async function putFile(path, data, message) {
  const body = { message, branch: BRANCH, content: b64enc(JSON.stringify(data, null, 1)) };
  if (shas.has(path)) body.sha = shas.get(path);
  const res = await fetch(API + path, { method: 'PUT', headers: headers(true), body: JSON.stringify(body) });
  if (res.status === 409 || res.status === 422) { const e = new Error('conflict'); e.conflict = true; throw e; }
  if (!res.ok) throw new Error('GitHub ' + res.status);
  const j = await res.json();
  shas.set(path, j.content.sha);
}

/* ---------- study state ---------- */

export async function pullState() {
  try {
    const remote = await getFile(STATE_PATH);
    if (!remote) return;
    const mine = local.getState();
    const merged = mergeState(mine, remote.data);
    if (differs(merged, mine)) local.setState(merged);
  } catch (e) { /* offline: keep going with the local copy */ }
}

async function pushState(attempt = 0) {
  if (!getToken()) return;
  try {
    const remote = await getFile(STATE_PATH);
    const mine = local.getState();
    const merged = remote ? mergeState(mine, remote.data) : mine;
    if (differs(merged, mine)) local.setState(merged, { silent: true });
    if (!remote || differs(merged, remote.data)) await putFile(STATE_PATH, merged, 'study state');
    setStatus('ok');
  } catch (e) {
    if (e.conflict && attempt < 2) return pushState(attempt + 1);
    setStatus('err');
  }
}

/* ---------- ink ---------- */

export async function pullInk(source, unit) {
  try {
    const remote = await getFile(inkPath(source, unit));
    if (!remote) return false;
    const mine = local.getInk(source, unit);
    const merged = mergeInk(mine, remote.data);
    if (differs(merged, mine)) { local.setInk(source, unit, merged, { silent: true }); return true; }
  } catch (e) { /* offline */ }
  return false;
}

async function pushInk(source, unit, attempt = 0) {
  if (!getToken()) return;
  const path = inkPath(source, unit);
  try {
    const remote = await getFile(path);
    const mine = local.getInk(source, unit);
    const merged = remote ? mergeInk(mine, remote.data) : mine;
    if (differs(merged, mine)) local.setInk(source, unit, merged, { silent: true });
    if (!remote || differs(merged, remote.data)) await putFile(path, merged, `ink ${source}/${unit}`);
    setStatus('ok');
  } catch (e) {
    if (e.conflict && attempt < 2) return pushInk(source, unit, attempt + 1);
    setStatus('err');
  }
}

function debounce(key, ms, fn) {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => { timers.delete(key); fn(); }, ms));
}

export function start() {
  setStatus(getToken() ? 'idle' : 'off');
  local.onChange((kind, detail) => {
    if (!getToken()) return;
    if (kind === 'state' || kind === 'lastPos') debounce('state', kind === 'lastPos' ? 15000 : 4000, () => pushState());
    else if (kind === 'ink') debounce(`ink:${detail.source}/${detail.unit}`, 8000, () => pushInk(detail.source, detail.unit));
  });
  // flush pending saves when the tab is hidden (switching apps on a tablet)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden' || !getToken()) return;
    for (const [key, tm] of [...timers]) {
      clearTimeout(tm); timers.delete(key);
      if (key === 'state') pushState();
      else { const [s, u] = key.slice(4).split('/'); pushInk(s, u); }
    }
  });
}

export async function testToken(tok) {
  const res = await fetch(`${API}${STATE_PATH}?ref=${BRANCH}`, { headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tok } });
  if (!(res.ok || res.status === 404)) throw new Error('HTTP ' + res.status);
}
