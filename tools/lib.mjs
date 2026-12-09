// Shared helpers for the Node tools: loading content/, cross-source reference resolution, KaTeX checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT = path.join(ROOT, 'content');

export function readJSON(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
export function writeJSON(p, obj) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

export function loadLibrary() { return readJSON(path.join(CONTENT, 'library.json')); }
export function sourceDir(id) { return path.join(CONTENT, id); }
export function loadSource(id) { return readJSON(path.join(sourceDir(id), 'source.json')); }
export function loadUnit(sourceId, file) { return readJSON(path.join(sourceDir(sourceId), file)); }

// Load everything: { library, sources: Map(id -> { source, units: [{ meta, unit, file }] }) }
export function loadAll() {
  const library = loadLibrary();
  const sources = new Map();
  for (const s of library.sources) {
    const source = loadSource(s.id);
    const units = source.units.map(meta => ({ meta, file: meta.file, unit: loadUnit(s.id, meta.file) }));
    sources.set(s.id, { source, units });
  }
  return { library, sources };
}

// Per-source id tables built from loaded units: ids (entity|page) and entity objects.
export function idTables(all) {
  const tables = new Map();
  for (const [sid, { units }] of all.sources) {
    const ids = new Map();
    for (const { unit } of units) {
      for (const e of unit.entities || []) ids.set(e.id, { type: 'entity', node: e, unit: unit.id });
      for (const part of unit.parts || []) for (const pg of part.pages || []) ids.set(pg.id, { type: 'page', node: pg, unit: unit.id });
    }
    tables.set(sid, ids);
  }
  return tables;
}

export function resolverFor(sourceId, tables) {
  return {
    resolve: (r) => { const t = tables.get(r.source || sourceId); return !!(t && t.has(r.id)); },
    entityOf: (id) => { const t = tables.get(sourceId); const x = t && t.get(id); return x && x.type === 'entity' ? x.node : null; },
  };
}

let katexMod = null;
export async function loadKatex() {
  if (katexMod !== null) return katexMod;
  try { katexMod = (await import('katex')).default; }
  catch { katexMod = false; }
  return katexMod;
}
