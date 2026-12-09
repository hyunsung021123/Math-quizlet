#!/usr/bin/env node
// Validate all content under content/ and (re)build each source's index.json.
//
//   node tools/validate.mjs                 validate everything, rebuild indexes if there are no errors
//   node tools/validate.mjs --fix           also fill in missing block ids (writes unit files)
//   node tools/validate.mjs --unit diestel/ch2   only report issues for that unit (cross-refs still resolved globally)
//   node tools/validate.mjs --warnings      print warnings too (default: errors + warning counts)
//   node tools/validate.mjs --file <unit.json> --source <id>   validate a standalone unit file (pipeline drafts)
//   node tools/validate.mjs --json          machine-readable report on stdout
// Exit code 1 if any error.
import path from 'node:path';
import fs from 'node:fs';
import { loadAll, idTables, resolverFor, writeJSON, sourceDir, readJSON, loadKatex, CONTENT } from './lib.mjs';
import { validateLibrary, validateSource, validateUnit, buildIndex, summarize } from '../shared/schema.js';
import { scanMd } from '../shared/md.js';
import { assignBlockIds } from './fix.mjs';

const args = process.argv.slice(2);
const has = (k) => args.includes(k);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const FIX = has('--fix'), SHOW_WARN = has('--warnings'), JSON_OUT = has('--json');
const ONLY = opt('--unit');
const FILE = opt('--file');

const katex = await loadKatex();
if (!katex && !JSON_OUT) console.warn('⚠ katex 패키지가 없어 수식 파싱 검사를 건너뜁니다 (npm install 필요)');

function katexHook(issues, legacy) {
  if (!katex) return undefined;
  return (p, src) => {
    for (const m of scanMd(src).math) {
      try { katex.renderToString(m.tex, { displayMode: m.display, throwOnError: true, strict: 'ignore' }); }
      catch (e) {
        issues.push({ level: legacy ? 'warn' : 'error', path: p, msg: `KaTeX: ${String(e.message || e).replace(/^KaTeX parse error: /, '').slice(0, 160)}` });
      }
    }
  };
}

const report = []; // { scope, issues }
const all = loadAll();
report.push({ scope: 'library', issues: validateLibrary(all.library) });
const tables = idTables(all);

let standalone = null;
if (FILE) {
  // A draft unit that is not (yet) registered: resolve its own ids + the source's published ids.
  const sid = opt('--source');
  standalone = readJSON(path.resolve(FILE));
  const t = new Map(tables.get(sid || standalone.source) || []);
  for (const e of standalone.entities || []) t.set(e.id, { type: 'entity', node: e });
  for (const part of standalone.parts || []) for (const pg of part.pages || []) t.set(pg.id, { type: 'page', node: pg });
  tables.set(sid || standalone.source, t);
  if (FIX && assignBlockIds(standalone)) writeJSON(path.resolve(FILE), standalone);
  const issues = [];
  const r = resolverFor(sid || standalone.source, tables);
  const legacy = standalone.origin && standalone.origin.kind === 'v1-migrated';
  issues.push(...validateUnit(standalone, { ...r, onMd: katexHook(issues, legacy) }));
  report.push({ scope: FILE, issues });
} else {
  for (const [sid, { source, units }] of all.sources) {
    report.push({ scope: `${sid}/source.json`, issues: validateSource(source) });
    for (const u of units) {
      const scope = `${sid}/${u.meta.id}`;
      if (ONLY && ONLY !== scope) continue;
      if (u.unit.id !== u.meta.id) report.push({ scope, issues: [{ level: 'error', path: 'unit.id', msg: `source.json의 id(${u.meta.id})와 다릅니다` }] });
      if (u.unit.source !== sid) report.push({ scope, issues: [{ level: 'error', path: 'unit.source', msg: `source(${sid})와 다릅니다` }] });
      if (FIX && assignBlockIds(u.unit)) writeJSON(path.join(sourceDir(sid), u.file), u.unit);
      const issues = [];
      const legacy = u.unit.origin && u.unit.origin.kind === 'v1-migrated';
      issues.push(...validateUnit(u.unit, { ...resolverFor(sid, tables), onMd: katexHook(issues, legacy) }));
      report.push({ scope, issues });
    }
    // ids must be unique across the whole source (pages and entities share one namespace)
    const seen = new Map(), dup = [];
    for (const { unit } of units) {
      const own = [...(unit.entities || []).map(e => e.id), ...(unit.parts || []).flatMap(p => (p.pages || []).map(pg => pg.id))];
      for (const id of own) { if (seen.has(id) && seen.get(id) !== unit.id) dup.push({ level: 'error', path: id, msg: `ID가 ${seen.get(id)}와 ${unit.id}에 중복` }); seen.set(id, unit.id); }
    }
    if (dup.length) report.push({ scope: `${sid} (source 전체)`, issues: dup });
  }
}

const total = summarize(report.flatMap(r => r.issues));

if (JSON_OUT) {
  process.stdout.write(JSON.stringify({ total, report }, null, 2));
} else {
  for (const { scope, issues } of report) {
    const s = summarize(issues);
    if (!s.errors && !s.warnings) continue;
    console.log(`\n■ ${scope}: 오류 ${s.errors}, 경고 ${s.warnings}`);
    for (const i of issues) {
      if (i.level === 'error' || SHOW_WARN) console.log(`  ${i.level === 'error' ? '✗' : '·'} ${i.path}: ${i.msg}`);
    }
  }
  console.log(`\n합계: 오류 ${total.errors}, 경고 ${total.warnings}`);
}

if (!total.errors && !FILE) {
  for (const [sid, { source, units }] of all.sources) {
    const idx = buildIndex(source, units.map(u => u.unit));
    const p = path.join(sourceDir(sid), 'index.json');
    const before = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    const after = JSON.stringify(idx) + '\n';
    if (before !== after) { fs.writeFileSync(p, after, 'utf8'); if (!JSON_OUT) console.log(`index 갱신: ${path.relative(CONTENT, p)}`); }
  }
}
process.exit(total.errors ? 1 : 0);
