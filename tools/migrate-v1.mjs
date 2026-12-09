#!/usr/bin/env node
// One-time conversion of V1 content (legacy/data-v1/manifest.json + *.json) into mq@2 (content/).
// Usage: node tools/migrate-v1.mjs [--data data] [--out content]
// Re-running regenerates the migrated units from the V1 files; units whose origin is not "v1-migrated"
// (i.e. already replaced by V2 production) are left untouched.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJSON, writeJSON } from './lib.mjs';
import { migrateChapter } from '../shared/migrate-v1.js';
import { SCHEMA } from '../shared/schema.js';
import { assignBlockIds } from './fix.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DATA = path.resolve(ROOT, opt('--data', 'legacy/data-v1'));
const OUT = path.resolve(ROOT, opt('--out', 'content'));

// V1 manifest "book" field -> V2 source
const SOURCES = {
  'Ziegler — Lectures on Polytopes': { id: 'ziegler', title: 'Lectures on Polytopes', authors: ['Günter M. Ziegler'], edition: 'GTM 152', fields: ['discrete geometry', 'polytopes'] },
  'Hatcher — Algebraic Topology': { id: 'hatcher', title: 'Algebraic Topology', authors: ['Allen Hatcher'], fields: ['algebraic topology'] },
  'Shakarchi — Complex Analysis': { id: 'stein-shakarchi', title: 'Complex Analysis', authors: ['Elias M. Stein', 'Rami Shakarchi'], edition: 'Princeton Lectures in Analysis II', fields: ['complex analysis'] },
  'Park — Introduction to Algebraic Geometry': { id: 'park-ag', title: 'Introduction to Algebraic Geometry', authors: ['Jinhyung Park'], kind: 'notes', group: '강의 노트', fields: ['algebraic geometry'] },
  'Kim — Introduction to Graph Theory': { id: 'kim-gt', title: 'Introduction to Graph Theory (Lecture Notes)', authors: ['Jaehoon Kim'], kind: 'notes', group: '강의 노트', edition: 'KAIST Fall 2026', fields: ['graph theory'] },
  'Diestel — Graph Theory': { id: 'diestel', title: 'Graph Theory', authors: ['Reinhard Diestel'], edition: '6th', fields: ['graph theory'] },
};
// chapters the V1 pipeline had not finished
const PARTIAL = new Set(['hatcher/ch3']);

function chapterNo(title) {
  const m = /^(?:Chapter\s+)?(\d+)[.\s]/i.exec(String(title).trim());
  return m ? +m[1] : null;
}

const manifest = readJSON(path.join(DATA, 'manifest.json'));
const bySource = new Map();
for (const t of manifest.topics) {
  const s = SOURCES[t.book];
  if (!s) throw new Error(`알 수 없는 book: ${t.book}`);
  if (!bySource.has(s.id)) bySource.set(s.id, { meta: s, topics: [] });
  bySource.get(s.id).topics.push(t);
}

const libPath = path.join(OUT, 'library.json');
const library = fs.existsSync(libPath) ? readJSON(libPath) : { schema: SCHEMA.library, sources: [] };
let totalReport = [];

for (const [sid, { meta, topics }] of bySource) {
  const srcPath = path.join(OUT, sid, 'source.json');
  const existing = fs.existsSync(srcPath) ? readJSON(srcPath) : null;
  const used = new Set();
  const migrated = [];
  const legacyMap = {}; // V1 topic id -> unit id (lets the viewer reopen a V1 "last position")
  // keep ids of non-migrated (V2) units reserved so migrated ids never collide with them
  const keep = new Map();
  if (existing) for (const u of existing.units) {
    const f = path.join(OUT, sid, u.file);
    if (!fs.existsSync(f)) continue;
    const unit = readJSON(f);
    if (unit.origin && unit.origin.kind !== 'v1-migrated') {
      keep.set(u.id, u);
      for (const e of unit.entities || []) used.add(e.id);
      for (const p of unit.parts || []) for (const pg of p.pages || []) used.add(pg.id);
    }
  }
  topics.sort((a, b) => (chapterNo(a.title) ?? 99) - (chapterNo(b.title) ?? 99));
  for (const t of topics) {
    const ch = chapterNo(t.title);
    const unitId = ch != null ? `ch${ch}` : t.id.replace(/[^a-z0-9-]/g, '-');
    if (keep.has(unitId)) { console.log(`skip ${sid}/${unitId} (V2 콘텐츠가 이미 있음)`); continue; }
    const v1 = readJSON(path.join(DATA, t.file));
    const { unit, report } = migrateChapter(v1, { sourceId: sid, unitId, topicId: t.id, chapterNo: ch, used });
    assignBlockIds(unit);
    legacyMap[t.id] = unitId;
    writeJSON(path.join(OUT, sid, `${unitId}.json`), unit);
    migrated.push({ id: unitId, title: unit.title, file: `${unitId}.json`, status: PARTIAL.has(`${sid}/${unitId}`) ? 'partial' : 'complete' });
    totalReport = totalReport.concat(report.map(r => `[${sid}] ${r}`));
    const pages = unit.parts.reduce((n, p) => n + p.pages.length, 0);
    console.log(`${sid}/${unitId}: entities ${unit.entities.length}, parts ${unit.parts.length}, pages ${pages}`);
  }
  const units = migrated.concat([...keep.values()]).sort((a, b) => (+(a.id.match(/\d+/) || [99])[0]) - (+(b.id.match(/\d+/) || [99])[0]));
  writeJSON(srcPath, {
    schema: SCHEMA.source, id: sid, title: meta.title, authors: meta.authors, kind: meta.kind || 'book',
    ...(meta.edition ? { edition: meta.edition } : {}), fields: meta.fields, lang: 'ko', units,
    legacy: Object.assign({}, existing && existing.legacy, legacyMap),
  });
  if (!library.sources.some(s => s.id === sid)) library.sources.push({ id: sid, title: meta.title, authors: meta.authors, kind: meta.kind || 'book', group: meta.group || '전공서' });
}
writeJSON(libPath, library);
if (totalReport.length) { console.log('\n변환 보고:'); for (const r of totalReport) console.log(' - ' + r); }
