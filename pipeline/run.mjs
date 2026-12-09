#!/usr/bin/env node
// Math-quizlet V2 content pipeline — docs/v2/DESIGN.md §8, usage in pipeline/README.md.
//
//   node pipeline/run.mjs <source>/<unit> [--stages analyze,design,write,assemble,review,revise]
//        [--engine claude|codex] [--model opus] [--review-engine codex|claude] [--review-model M]
//        [--sections 2.1,2.2] [--pdf a.pdf,b.pdf] [--force] [--effort high]
//   node pipeline/run.mjs check <analyze|design|write|unit|review> <source>/<unit> [--batch w1]
//   node pipeline/run.mjs publish <source>/<unit>
//   node pipeline/run.mjs status <source>/<unit>
//
// Every stage leaves a file in pipeline/work/<source>/<unit>/, so a run can stop anywhere and resume.
// The generating agent may only read the repo and write inside that work folder; the runner re-checks
// every output itself instead of trusting the agent's claim that it passed.
// Exit codes: 0 ok · 1 error · 2 subscription/quota limit (safe to retry later).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { ROOT, readJSON, writeJSON, loadAll, loadKatex, sourceDir } from '../tools/lib.mjs';
import { validateUnit, summarize, SCHEMA, RE, ENTITY_KINDS, LAYERS } from '../shared/schema.js';
import { scanMd } from '../shared/md.js';
import { assignBlockIds } from '../tools/fix.mjs';

const STAGES = ['analyze', 'design', 'write', 'assemble', 'review', 'revise'];
const VALUE_OPTS = new Set(['engine', 'model', 'review-engine', 'review-model', 'stages', 'sections', 'pdf', 'batch', 'as', 'effort']);
const PROMPTS = path.join(ROOT, 'pipeline', 'prompts');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

/* ------------------------------------------------------------ args */

function parseArgs(argv) {
  const out = { _: [], o: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      if (VALUE_OPTS.has(k)) out.o[k] = argv[++i];
      else out.o[k] = true;
    } else out._.push(a);
  }
  return out;
}

class Fail extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

function parseTarget(t) {
  const m = /^([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/.exec(t || '');
  if (!m) throw new Fail(`대상은 <source>/<unit> 형식이어야 합니다 (받은 값: ${t})`);
  return { sid: m[1], uid: m[2], target: t, work: path.join(ROOT, 'pipeline', 'work', m[1], m[2]) };
}

/* ------------------------------------------------------------ job + inputs */

function loadSourcesRegistry() {
  const p = path.join(ROOT, 'pipeline', 'sources.json');
  return fs.existsSync(p) ? readJSON(p) : {};
}

function discoverPdfs(sid, uid, sections) {
  const reg = loadSourcesRegistry()[sid];
  if (!reg || !reg.pdfDir) return [];
  const dir = path.resolve(ROOT, reg.pdfDir);
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.pdf')).sort();
  let pats;
  if (sections && sections.length) pats = sections.map(s => `__${s.replace(/\./g, '_')}_`);
  else {
    const m = /^ch(\d+)/.exec(uid);
    if (!m) return [];
    pats = [`__${m[1]}_`];
  }
  const excl = reg.exclude ? new RegExp(reg.exclude) : null;
  const own = files.filter(f => pats.some(p => f.includes(p)) && !(excl && excl.test(f)));
  if (!own.length) return [];
  // files every unit of this source reads first (e.g. a notation guide)
  const common = (reg.common || []).filter(f => files.includes(f) && !own.includes(f));
  return [...common, ...own].map(f => path.join(dir, f));
}

function loadJob(T, o, { create = false } = {}) {
  const p = path.join(T.work, 'job.json');
  if (fs.existsSync(p)) return readJSON(p);
  if (!create) throw new Fail(`작업 폴더가 없습니다: ${rel(T.work)} — 먼저 node pipeline/run.mjs ${T.target} 로 시작하세요`);
  const sections = o.sections ? String(o.sections).split(',').map(s => s.trim()).filter(Boolean) : null;
  const pdfs = o.pdf ? String(o.pdf).split(',').map(s => path.resolve(s.trim())) : discoverPdfs(T.sid, T.uid, sections);
  if (!pdfs.length) throw new Fail(`원문 PDF를 찾지 못했습니다. pipeline/sources.json에 ${T.sid}를 등록하거나 --pdf a.pdf,b.pdf 로 주세요`);
  for (const f of pdfs) if (!fs.existsSync(f)) throw new Fail(`PDF가 없습니다: ${f}`);
  const job = { target: T.target, source: T.sid, unit: T.uid, sections, pdfs: pdfs.map(rel), texts: [], sessions: {}, history: [], createdAt: new Date().toISOString() };
  writeJSON(p, job);
  return job;
}
const saveJob = (T, job) => writeJSON(path.join(T.work, 'job.json'), job);

// Plain-text copies of the PDFs for engines that cannot read PDF (codex). Math may be garbled; the PDF stays authoritative.
function ensureTexts(T, job) {
  const want = job.pdfs.map(p => `pipeline/work/${T.sid}/${T.uid}/text/${path.basename(p, '.pdf')}.txt`);
  if (want.every(w => fs.existsSync(path.join(ROOT, w)))) { job.texts = want; return; }
  fs.mkdirSync(path.join(T.work, 'text'), { recursive: true });
  const py = `import sys, pypdf\nfor src, dst in zip(sys.argv[1::2], sys.argv[2::2]):\n    r = pypdf.PdfReader(src)\n    with open(dst, 'w', encoding='utf-8') as f:\n        for i, p in enumerate(r.pages):\n            f.write(f"\\n\\n=== PDF page {i+1} ===\\n")\n            f.write(p.extract_text() or '')\n`;
  const argv = job.pdfs.flatMap((p, i) => [path.join(ROOT, p), path.join(ROOT, want[i])]);
  for (const exe of process.platform === 'win32' ? ['py', 'python'] : ['python3', 'python']) {
    const r = spawnSync(exe, ['-I', '-c', py, ...argv], { encoding: 'utf8' });
    if (r.status === 0) { job.texts = want; return; }
  }
  console.warn('⚠ PDF 텍스트 추출 실패(pypdf 필요: pip install pypdf). codex 엔진은 원문을 읽지 못합니다.');
}

// ids the new unit may reference (other units' entities and pages) and ids it must not take.
// The unit being replaced (same id, V1-migrated) is archived on publish with v1- prefixed entity ids, so its entity
// ids are free; its page ids stay (they key progress/ink) and remain taken.
function buildContext(T) {
  const all = loadAll();
  const s = all.sources.get(T.sid);
  const referable = {}, pages = {}, taken = new Set();
  if (s) for (const { unit } of s.units) {
    const replaced = unit.id === T.uid;
    // V1-migrated units are due to be regenerated; when that happens their entity ids get a v1- prefix, so a new unit
    // must not reference them (their ids stay taken).
    const v1 = !!(unit.origin && unit.origin.kind === 'v1-migrated');
    for (const e of unit.entities || []) {
      if (replaced) continue;
      if (!v1) referable[e.id] = { unit: unit.id, kind: e.kind, label: e.label || null, name: e.name || null };
      taken.add(e.id);
    }
    for (const part of unit.parts || []) {
      taken.add(part.id);
      for (const pg of part.pages || []) { taken.add(pg.id); if (!replaced && !v1) pages[pg.id] = { unit: unit.id, title: pg.title }; }
    }
  }
  const ctx = {
    note: 'referable: 다른 단원의 entity, pages: 다른 단원의 페이지 — 둘 다 [[id]]로 참조할 수 있다. taken: 이미 쓰인 id — 새로 만들면 안 된다.',
    referable, pages, taken: [...taken].sort(),
  };
  writeJSON(path.join(T.work, 'context.json'), ctx);
  return { referable, pages, taken };
}

/* ------------------------------------------------------------ engines */

function quotaLike(s) { return /usage limit|rate limit|quota|limit reached|resets? (at|in)|spend limit|Claude AI usage|hour limit|weekly limit|hit your .{0,20}limit/i.test(s || ''); }

async function runEngine({ engine, model, effort, prompt, T, label, resume }) {
  const logs = path.join(T.work, 'logs');
  fs.mkdirSync(logs, { recursive: true });
  const t0 = Date.now();
  let cmd, argv, shell = false;
  const lastMsg = path.join(logs, `${label}.last.txt`);
  if (engine === 'claude') {
    cmd = process.platform === 'win32' ? 'claude.exe' : 'claude';
    argv = ['-p', '--output-format', 'json', '--permission-mode', 'dontAsk', '--strict-mcp-config', '--disable-slash-commands'];
    if (model) argv.push('--model', model);
    if (effort) argv.push('--effort', effort);
    if (resume) argv.push('--resume', resume);
    argv.push('--allowedTools', 'Read', 'Glob', 'Grep', `Write(pipeline/work/${T.sid}/${T.uid}/**)`, `Edit(pipeline/work/${T.sid}/${T.uid}/**)`,
      'Bash(node pipeline/run.mjs check:*)');
  } else if (engine === 'codex') {
    cmd = 'codex'; shell = process.platform === 'win32';
    argv = ['exec', '-C', ROOT, '-s', 'workspace-write', '--skip-git-repo-check', '-o', lastMsg];
    if (model) argv.push('-m', model);
    argv.push('-');
  } else throw new Fail(`알 수 없는 엔진: ${engine}`);

  console.log(`  ▸ ${label}: ${engine}${model ? ':' + model : ''}${resume ? ' (이어서)' : ''} …`);
  const { code, stdout, stderr } = await new Promise((resolve) => {
    // the Windows npm shim (codex.cmd) needs a shell: pass one quoted command line instead of shell + argv
    const q = (x) => (/^[\w.:\/=-]+$/.test(x) ? x : `"${x.replace(/"/g, '\\"')}"`);
    const p = shell ? spawn([cmd, ...argv].map(q).join(' '), { cwd: ROOT, shell: true, windowsHide: true })
                    : spawn(cmd, argv, { cwd: ROOT, windowsHide: true });
    let so = '', se = '';
    p.stdout.on('data', d => { so += d; });
    p.stderr.on('data', d => { se += d; });
    p.on('error', e => resolve({ code: -1, stdout: so, stderr: String(e) }));
    p.on('close', c => resolve({ code: c, stdout: so, stderr: se }));
    p.stdin.end(prompt);
  });
  fs.writeFileSync(path.join(logs, `${label}.out.txt`), stdout + (stderr ? '\n--- stderr ---\n' + stderr : ''), 'utf8');
  const ms = Date.now() - t0;
  if (engine === 'claude') {
    let j = null;
    try { j = JSON.parse(stdout.trim().split('\n').pop()); } catch { /* not json */ }
    if (!j) {
      if (quotaLike(stdout + stderr)) throw new Fail(`구독 사용 한도: ${(stdout + stderr).trim().slice(0, 300)}`, 2);
      throw new Fail(`claude 실행 실패(code ${code}): ${(stderr || stdout).trim().slice(0, 400)}`);
    }
    if (j.is_error) {
      if (quotaLike(j.result)) throw new Fail(`구독 사용 한도: ${String(j.result).slice(0, 300)}`, 2);
      throw new Fail(`claude 오류: ${String(j.result).slice(0, 400)}`);
    }
    return { sessionId: j.session_id, text: j.result || '', ms, cost: j.total_cost_usd ?? null };
  }
  if (code !== 0) {
    if (quotaLike(stdout + stderr)) throw new Fail(`codex 사용 한도: ${(stderr || stdout).trim().slice(-300)}`, 2);
    throw new Fail(`codex 실행 실패(code ${code}): ${(stderr || stdout).trim().slice(-400)}`);
  }
  return { sessionId: null, text: fs.existsSync(lastMsg) ? fs.readFileSync(lastMsg, 'utf8') : stdout, ms, cost: null };
}


/* ------------------------------------------------------------ prompts */

function sourceList(job, engine) {
  if (engine === 'codex' && job.texts.length) return job.texts.map((t, i) => `\`${t}\` (PDF: \`${job.pdfs[i]}\`)`).join(', ') + ' — 텍스트 추출본이라 수식이 깨질 수 있다';
  return job.pdfs.map(p => `\`${p}\``).join(', ');
}

function buildPrompt(stage, T, job, engine, vars = {}) {
  const work = rel(T.work);
  const fill = (s) => s
    .replace(/\{\{WORK\}\}/g, work).replace(/\{\{UNIT\}\}/g, T.uid).replace(/\{\{SOURCE\}\}/g, T.sid)
    .replace(/\{\{TARGET\}\}/g, T.target).replace(/\{\{SOURCES\}\}/g, sourceList(job, engine))
    .replace(/\{\{BATCH\}\}/g, vars.batch || '').replace(/\{\{DONE_BATCHES\}\}/g, vars.done || '없음');
  const src = (() => { try { return readJSON(path.join(sourceDir(T.sid), 'source.json')); } catch { return null; } })();
  const head = [
    fill(fs.readFileSync(path.join(PROMPTS, 'principles.md'), 'utf8')),
    fill(fs.readFileSync(path.join(PROMPTS, `${stage}.md`), 'utf8')),
    '## 작업 정보',
    `- 대상: ${T.target}${src ? ` — ${src.title}${src.authors ? ' (' + src.authors.join(', ') + ')' : ''}` : ''}${job.sections ? ` · 범위: §${job.sections.join(', §')}` : ''}`,
    `- 원문: ${sourceList(job, engine)}`,
    `- 작업 폴더: \`${work}\` — 파일은 이 폴더 안에만 쓸 수 있다.`,
    '- 형식 명세(먼저 읽어라): `docs/v2/content-format.md`, 시각화: `docs/v2/viz.md`',
    `- 기존 id 정보: \`${work}/context.json\` (참조 가능한 entity, 쓸 수 없는 id)`,
    '- 끝나면 한두 줄로 무엇을 했는지만 답하라(파일 내용을 다시 출력하지 마라).',
  ];
  return head.join('\n\n');
}

/* ------------------------------------------------------------ checks */

const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
const isStr = (x) => typeof x === 'string' && x.trim().length > 0;

async function mathIssues(src, where, out) {
  const katex = await loadKatex();
  const { errors, math } = scanMd(src);
  for (const e of errors) out.push(`${where}: ${e}`);
  if (katex) for (const m of math) {
    try { katex.renderToString(m.tex, { displayMode: m.display, throwOnError: true, strict: 'ignore' }); }
    catch (e) { out.push(`${where}: KaTeX ${String(e.message || e).replace(/^KaTeX parse error: /, '').slice(0, 140)}`); }
  }
}

function readWorkJSON(T, name) {
  const p = path.join(T.work, name);
  if (!fs.existsSync(p)) throw new Fail(`${rel(p)}가 없습니다`);
  try { return readJSON(p); } catch (e) { throw new Fail(`${rel(p)} JSON 파싱 실패: ${e.message}`); }
}

async function checkAnalyze(T) {
  const a = readWorkJSON(T, 'analysis.json');
  const { referable, taken } = buildContext(T);
  const errs = [];
  for (const k of ['title', 'summary']) if (!isStr(a[k])) errs.push(`${k}: 문자열이 필요합니다`);
  for (const k of ['goals', 'entities', 'checklist']) if (!Array.isArray(a[k]) || !a[k].length) errs.push(`${k}: 비어 있지 않은 배열이 필요합니다`);
  if (a.title) await mathIssues(a.title, 'title', errs);
  if (a.summary) await mathIssues(a.summary, 'summary', errs);
  const ids = new Set();
  for (const [i, e] of (a.entities || []).entries()) {
    const w = `entities[${i}]${e && e.id ? ' ' + e.id : ''}`;
    if (!isObj(e)) { errs.push(`${w}: 객체가 아닙니다`); continue; }
    if (!isStr(e.id) || !RE.nodeId.test(e.id)) errs.push(`${w}: id 형식 오류`);
    else if (ids.has(e.id)) errs.push(`${w}: 중복 id`);
    else if (taken.has(e.id)) errs.push(`${w}: 이미 쓰인 id(context.json의 taken)`);
    ids.add(e.id);
    if (!ENTITY_KINDS.includes(e.kind)) errs.push(`${w}: kind는 ${ENTITY_KINDS.join('|')} 중 하나`);
    if (!isStr(e.statement)) errs.push(`${w}: statement가 필요합니다`); else await mathIssues(e.statement, `${w}.statement`, errs);
    if (e.label) await mathIssues(e.label, `${w}.label`, errs);
    if (e.name) await mathIssues(e.name, `${w}.name`, errs);
  }
  for (const [i, e] of (a.entities || []).entries()) for (const d of (e && e.depends) || []) {
    if (!ids.has(d) && !referable[d] && !/^[a-z0-9-]+:/.test(d)) errs.push(`entities[${i}].depends: 알 수 없는 id ${d}`);
  }
  return { errors: errs, warnings: [] };
}

function planPages(plan) {
  const out = [];
  for (const part of plan.parts || []) for (const pg of part.pages || []) out.push(Object.assign({ part: part.id }, pg));
  return out;
}

async function checkDesign(T) {
  const a = readWorkJSON(T, 'analysis.json');
  const plan = readWorkJSON(T, 'plan.json');
  const { taken } = buildContext(T);
  const errs = [], warns = [];
  const entityIds = new Set((a.entities || []).map(e => e.id));
  if (!Array.isArray(plan.parts) || !plan.parts.length) errs.push('parts: 비어 있지 않은 배열이 필요합니다');
  const seen = new Set();
  const claim = (id, w) => {
    if (!isStr(id) || !RE.nodeId.test(id)) errs.push(`${w}: id 형식 오류 ${JSON.stringify(id)}`);
    else if (seen.has(id) || entityIds.has(id)) errs.push(`${w}: 중복 id ${id}`);
    else if (taken.has(id)) errs.push(`${w}: 이미 쓰인 id ${id}`);
    seen.add(id);
  };
  const covered = new Set();
  for (const [pi, part] of (plan.parts || []).entries()) {
    claim(part.id, `parts[${pi}]`);
    if (!isStr(part.title)) errs.push(`parts[${pi}].title이 필요합니다`);
    if (!Array.isArray(part.pages) || !part.pages.length) { errs.push(`parts[${pi}].pages가 비어 있습니다`); continue; }
    for (const [gi, pg] of part.pages.entries()) {
      const w = `parts[${pi}].pages[${gi}]`;
      claim(pg.id, w);
      if (!isStr(pg.title)) errs.push(`${w}.title이 필요합니다`);
      if (!isStr(pg.goal)) errs.push(`${w}.goal이 필요합니다`);
      if (pg.layer !== undefined && !LAYERS.includes(pg.layer)) errs.push(`${w}.layer는 ${LAYERS.join('|')}`);
      for (const e of pg.entities || []) { if (!entityIds.has(e)) errs.push(`${w}.entities: analysis에 없는 ${e}`); covered.add(e); }
    }
  }
  for (const id of entityIds) if (!covered.has(id)) errs.push(`entity ${id}가 어느 페이지에도 배정되지 않았습니다`);
  const order = planPages(plan).map(p => p.id);
  if (!Array.isArray(plan.batches) || !plan.batches.length) errs.push('batches: 비어 있지 않은 배열이 필요합니다');
  else {
    const flat = plan.batches.flatMap(b => b.pages || []);
    const bids = new Set();
    for (const b of plan.batches) { if (!isStr(b.id) || !/^[a-z0-9-]+$/.test(b.id) || bids.has(b.id)) errs.push(`batches: id 오류 ${JSON.stringify(b.id)}`); bids.add(b.id); }
    if (flat.join('|') !== order.join('|')) errs.push('batches: 모든 페이지가 plan 순서대로 정확히 한 번씩 배치에 들어가야 합니다');
  }
  return { errors: errs, warnings: warns };
}

// Who first shows each entity (plan order) → that batch owns its full object.
function ownership(plan) {
  const batchOf = new Map();
  for (const b of plan.batches || []) for (const p of b.pages || []) batchOf.set(p, b.id);
  const owner = new Map();
  for (const pg of planPages(plan)) for (const e of pg.entities || []) if (!owner.has(e)) owner.set(e, batchOf.get(pg.id));
  return owner;
}

function assembleUnit(T, job, { upTo = null, strict = true } = {}) {
  const a = readWorkJSON(T, 'analysis.json');
  const plan = readWorkJSON(T, 'plan.json');
  const errs = [], warns = [];
  const entities = [], byPart = new Map((plan.parts || []).map(p => [p.id, []]));
  const ents = new Set();
  for (const b of plan.batches) {
    const f = path.join(T.work, 'pages', `${b.id}.json`);
    if (!fs.existsSync(f)) { if (strict) errs.push(`배치 ${b.id}가 아직 없습니다`); if (b.id === upTo) break; continue; }
    let frag;
    try { frag = readJSON(f); } catch (e) { errs.push(`pages/${b.id}.json 파싱 실패: ${e.message}`); continue; }
    for (const e of frag.entities || []) { if (ents.has(e.id)) errs.push(`entity ${e.id}가 여러 배치에 있습니다`); ents.add(e.id); entities.push(e); }
    for (const pg of frag.pages || []) {
      const { part, ...page } = pg;
      if (!byPart.has(part)) { errs.push(`${b.id}: 페이지 ${pg.id}의 part "${part}"가 plan에 없습니다`); continue; }
      byPart.get(part).push(page);
    }
    if (b.id === upTo) break;
  }
  const parts = (plan.parts || []).map(p => ({ id: p.id, title: p.title, pages: byPart.get(p.id) })).filter(p => p.pages.length);
  const unit = {
    schema: SCHEMA.unit, id: T.uid, source: T.sid, title: a.title, summary: a.summary,
    origin: { kind: 'v2', createdAt: new Date().toISOString().slice(0, 10), engine: job.engineLabel || 'claude', notes: `pipeline/run.mjs · 원문 ${job.pdfs.length}개 파일${job.sections ? ' · §' + job.sections.join(', §') : ''}` },
    covers: Array.isArray(a.covers) ? a.covers.filter(c => c && isStr(c.loc)).map(c => (Array.isArray(c.pages) && c.pages.length === 2 && c.pages.every(Number.isInteger) ? { loc: c.loc, pages: c.pages } : { loc: c.loc })) : undefined,
    entities, parts,
  };
  if (!unit.covers || !unit.covers.length) delete unit.covers;
  assignBlockIds(unit);
  return { unit, analysis: a, plan, errors: errs, warnings: warns };
}

async function validateDraft(T, unit, analysis, { extraIds = [] } = {}) {
  const { referable, pages: otherPages, taken } = buildContext(T);
  const own = new Map();
  for (const e of unit.entities || []) own.set(e.id, e);
  const pageIds = new Set((unit.parts || []).flatMap(p => p.pages.map(pg => pg.id)));
  const later = new Set(extraIds);
  const anal = new Map((analysis.entities || []).map(e => [e.id, e]));
  const resolve = (r) => (r.source ? r.source !== T.sid || !!referable[r.id] : own.has(r.id) || pageIds.has(r.id) || !!referable[r.id] || !!otherPages[r.id] || later.has(r.id));
  const all = loadAll();
  const s = all.sources.get(T.sid);
  const other = new Map();
  if (s) for (const { unit: u } of s.units) if (u.id !== T.uid && !(u.origin && u.origin.kind === 'v1-migrated')) for (const e of u.entities || []) other.set(e.id, e);
  const entityOf = (id) => own.get(id) || other.get(id) || (later.has(id) && anal.has(id) ? Object.assign({ statement: anal.get(id).statement }, anal.get(id), { proof: undefined }) : null);
  const katex = await loadKatex();
  const tex = [];
  const onMd = katex ? (p, src) => {
    for (const m of scanMd(src).math) {
      try { katex.renderToString(m.tex, { displayMode: m.display, throwOnError: true, strict: 'ignore' }); }
      catch (e) { tex.push({ level: 'error', path: p, msg: 'KaTeX ' + String(e.message || e).replace(/^KaTeX parse error: /, '').slice(0, 140) }); }
    }
  } : undefined;
  const issues = [...validateUnit(unit, { resolve, entityOf, onMd }), ...tex];
  const errs = [], warns = [];
  for (const i of issues) (i.level === 'error' ? errs : warns).push(`${i.path}: ${i.msg}`);
  for (const id of own.keys()) if (taken.has(id)) errs.push(`entity ${id}: 이미 다른 단원에서 쓰인 id`);
  for (const id of pageIds) if (taken.has(id)) errs.push(`page ${id}: 이미 다른 단원에서 쓰인 id`);
  return { errors: [...new Set(errs)], warnings: warns };
}

async function checkWrite(T, job, batch) {
  const plan = readWorkJSON(T, 'plan.json');
  const b = (plan.batches || []).find(x => x.id === batch);
  if (!b) throw new Fail(`plan.json에 배치 ${batch}가 없습니다`);
  const frag = readWorkJSON(T, path.join('pages', `${batch}.json`));
  const errs = [], warns = [];
  if (!Array.isArray(frag.pages) || !frag.pages.length) errs.push('pages: 비어 있지 않은 배열이 필요합니다');
  const written = new Set((frag.pages || []).map(p => p.id));
  for (const pid of b.pages) if (!written.has(pid)) errs.push(`plan의 페이지 ${pid}가 없습니다`);
  const planned = new Set(planPages(plan).map(p => p.id));
  for (const p of frag.pages || []) if (!planned.has(p.id)) warns.push(`plan에 없는 페이지 ${p.id}(나눈 것이라면 괜찮다)`);
  const owner = ownership(plan);
  const have = new Set((frag.entities || []).map(e => e.id));
  for (const [eid, bid] of owner) if (bid === batch && !have.has(eid)) errs.push(`이 배치가 소유한 entity ${eid}의 완전한 객체가 entities에 없습니다`);
  for (const eid of have) if (owner.get(eid) !== batch) errs.push(`entity ${eid}는 이 배치(${batch}) 소유가 아닙니다(소유: ${owner.get(eid) || '없음'})`);
  const { unit, analysis, errors } = assembleUnit(T, job, { upTo: batch, strict: false });
  errs.push(...errors);
  const laterIds = [...planPages(plan).map(p => p.id), ...(analysis.entities || []).map(e => e.id)];
  const v = await validateDraft(T, unit, analysis, { extraIds: laterIds });
  // report only what concerns this batch (earlier batches were checked when written)
  const mine = new Set([...written, ...have]);
  const concerns = (msg) => { const m = /parts\[(\d+)\]\.pages\[(\d+)\]/.exec(msg); if (m) { const pg = unit.parts[+m[1]].pages[+m[2]]; return pg && mine.has(pg.id); } const e = /entities\[(\d+)\]/.exec(msg); if (e) { const en = unit.entities[+e[1]]; return en && mine.has(en.id); } return true; };
  errs.push(...v.errors.filter(concerns).filter(m => !/이 단원에서 다루지 않은|coverage|페이지에서 다뤄지지/.test(m)));
  warns.push(...v.warnings.filter(concerns));
  return { errors: errs, warnings: warns };
}

async function checkUnit(T) {
  const unit = readWorkJSON(T, 'unit.json');
  const a = readWorkJSON(T, 'analysis.json');
  const v = await validateDraft(T, unit, a);
  const have = new Set((unit.entities || []).map(e => e.id));
  for (const e of a.entities || []) if (!have.has(e.id)) v.errors.push(`누락: analysis의 entity ${e.id}가 unit에 없습니다`);
  return v;
}

async function checkReview(T) {
  const r = readWorkJSON(T, 'review.json');
  const errs = [];
  if (!['pass', 'revise'].includes(r.verdict)) errs.push('verdict는 pass | revise');
  if (!Array.isArray(r.issues)) errs.push('issues 배열이 필요합니다');
  for (const [i, x] of (r.issues || []).entries()) {
    if (!isStr(x.id)) errs.push(`issues[${i}].id`);
    if (!['critical', 'major', 'minor'].includes(x.severity)) errs.push(`issues[${i}].severity`);
    if (!isStr(x.problem)) errs.push(`issues[${i}].problem`);
    if (x.where !== undefined && !isObj(x.where)) errs.push(`issues[${i}].where는 객체`);
  }
  if (r.verdict === 'pass' && (r.issues || []).some(x => x.severity !== 'minor')) errs.push('critical/major가 있으면 verdict는 revise여야 합니다');
  return { errors: errs, warnings: [] };
}

async function runCheck(stage, T, job, o) {
  switch (stage) {
    case 'analyze': return checkAnalyze(T);
    case 'design': return checkDesign(T);
    case 'write': if (!o.batch) throw new Fail('--batch가 필요합니다'); return checkWrite(T, job, o.batch);
    case 'unit': case 'assemble': case 'revise': return checkUnit(T);
    case 'review': return checkReview(T);
    default: throw new Fail(`알 수 없는 check 단계: ${stage}`);
  }
}

function printCheck(r, { max = 60 } = {}) {
  for (const e of r.errors.slice(0, max)) console.log(`  ✗ ${e}`);
  if (r.errors.length > max) console.log(`  … 오류 ${r.errors.length - max}개 더`);
  for (const w of r.warnings.slice(0, 20)) console.log(`  · ${w}`);
  console.log(`  → 오류 ${r.errors.length}, 경고 ${r.warnings.length}`);
}

/* ------------------------------------------------------------ stages */

async function engineStage({ stage, T, job, o, engine, model, out, label, vars, resumeKey }) {
  const prompt = buildPrompt(stage, T, job, engine, vars);
  const resume = resumeKey && engine === 'claude' ? job.sessions[resumeKey] : null;
  let r = await runEngine({ engine, model, effort: o.effort, prompt, T, label, resume });
  if (resumeKey && r.sessionId) job.sessions[resumeKey] = r.sessionId;
  job.history.push({ stage, label, engine, model: model || null, at: new Date().toISOString(), ms: r.ms, cost: r.cost });
  saveJob(T, job);
  const checkStage = stage === 'revise' ? 'unit' : stage;
  for (let attempt = 0; ; attempt++) {
    if (!fs.existsSync(path.join(T.work, out))) {
      if (attempt >= 1) throw new Fail(`${label}: ${out}를 만들지 못했습니다. 엔진 응답: ${r.text.slice(0, 300)}`);
    } else {
      const c = await runCheck(checkStage, T, job, { batch: vars && vars.batch });
      if (!c.errors.length) { if (c.warnings.length) printCheck(c); return; }
      console.log(`  검사 실패 (시도 ${attempt + 1}):`); printCheck(c, { max: 15 });
      if (attempt >= 2) throw new Fail(`${label}: 검사를 통과하지 못했습니다`);
    }
    // ask the same session (claude) or a fresh one (codex) to fix exactly what the runner found
    const errs = fs.existsSync(path.join(T.work, out)) ? (await runCheck(checkStage, T, job, { batch: vars && vars.batch })).errors : [`${out} 파일이 없습니다`];
    const fix = `${engine === 'claude' && r.sessionId ? '' : buildPrompt(stage, T, job, engine, vars) + '\n\n'}러너가 \`${rel(T.work)}/${out}\`를 검사한 결과 아래 오류가 남아 있다. 이 오류만 고쳐라(나머지는 건드리지 마라). 고친 뒤 check 명령을 다시 실행해 확인하라.\n\n` + errs.slice(0, 40).map(e => '- ' + e).join('\n');
    r = await runEngine({ engine, model, effort: o.effort, prompt: fix, T, label: `${label}-fix${attempt + 1}`, resume: engine === 'claude' ? r.sessionId : null });
    if (resumeKey && r.sessionId) job.sessions[resumeKey] = r.sessionId;
    job.history.push({ stage, label: `${label}-fix${attempt + 1}`, engine, model: model || null, at: new Date().toISOString(), ms: r.ms, cost: r.cost });
    saveJob(T, job);
  }
}

async function run(T, o) {
  fs.mkdirSync(T.work, { recursive: true });
  const job = loadJob(T, o, { create: true });
  const stages = o.stages ? String(o.stages).split(',') : STAGES;
  for (const s of stages) if (!STAGES.includes(s)) throw new Fail(`알 수 없는 단계 ${s} (${STAGES.join(', ')})`);
  const engine = o.engine || 'claude';
  const model = o.model || (engine === 'claude' ? 'opus' : null);
  // Review always runs in a fresh session that never saw the writer's context. Codex (a different model family) is
  // preferred by the plan, but this machine's ChatGPT account currently rejects every Codex model — opt in explicitly.
  const reviewEngine = o['review-engine'] || 'claude';
  const reviewModel = o['review-model'] || (reviewEngine === 'claude' ? 'opus' : null);
  job.engineLabel = `${engine}${model ? ':' + model : ''}`;
  buildContext(T);
  if (engine === 'codex' || reviewEngine === 'codex') ensureTexts(T, job);
  saveJob(T, job);
  const exists = (f) => fs.existsSync(path.join(T.work, f));
  const skip = (f, name) => { if (exists(f) && !o.force) { console.log(`■ ${name}: ${f}가 있어 건너뜀 (--force로 다시)`); return true; } return false; };

  for (const st of stages) {
    if (st === 'analyze') {
      if (skip('analysis.json', 'analyze')) continue;
      console.log('■ analyze');
      await engineStage({ stage: 'analyze', T, job, o, engine, model, out: 'analysis.json', label: 'analyze' });
    } else if (st === 'design') {
      if (skip('plan.json', 'design')) continue;
      console.log('■ design');
      await engineStage({ stage: 'design', T, job, o, engine, model, out: 'plan.json', label: 'design' });
    } else if (st === 'write') {
      const plan = readWorkJSON(T, 'plan.json');
      console.log(`■ write (${plan.batches.length}개 배치)`);
      const done = [];
      for (const b of plan.batches) {
        const out = path.join('pages', `${b.id}.json`);
        if (exists(out) && !o.force) {
          const c = await checkWrite(T, job, b.id);
          if (!c.errors.length) { console.log(`  ▸ ${b.id}: 이미 있음`); done.push(b.id); continue; }
        }
        fs.mkdirSync(path.join(T.work, 'pages'), { recursive: true });
        await engineStage({ stage: 'write', T, job, o, engine, model, out: out.split(path.sep).join('/'), label: `write-${b.id}`,
          vars: { batch: b.id, done: done.length ? done.join(', ') : '없음' }, resumeKey: 'write' });
        done.push(b.id);
      }
    } else if (st === 'assemble') {
      console.log('■ assemble');
      const { unit, errors } = assembleUnit(T, job);
      if (errors.length) { printCheck({ errors, warnings: [] }); throw new Fail('assemble 실패'); }
      writeJSON(path.join(T.work, 'unit.json'), unit);
      const c = await checkUnit(T);
      printCheck(c);
      if (c.errors.length) throw new Fail('assemble한 unit에 오류가 있습니다 — 해당 배치를 고친 뒤 다시 실행하세요');
    } else if (st === 'review') {
      if (exists('review.json') && !o.force) {
        const prev = readWorkJSON(T, 'review.json');
        const n = fs.readdirSync(T.work).filter(f => /^review-\d+\.json$/.test(f)).length + 1;
        fs.renameSync(path.join(T.work, 'review.json'), path.join(T.work, `review-${n}.json`));
        console.log(`  (이전 review → review-${n}.json, verdict ${prev.verdict})`);
      }
      if (reviewEngine === 'codex' && !job.texts.length) ensureTexts(T, job);
      console.log(`■ review (${reviewEngine})`);
      await engineStage({ stage: 'review', T, job, o, engine: reviewEngine, model: reviewModel, out: 'review.json', label: `review-${Date.now()}` });
      const r = readWorkJSON(T, 'review.json');
      const count = (s) => r.issues.filter(x => x.severity === s).length;
      console.log(`  verdict ${r.verdict} · critical ${count('critical')} · major ${count('major')} · minor ${count('minor')}`);
    } else if (st === 'revise') {
      const r = readWorkJSON(T, 'review.json');
      if (r.verdict === 'pass' && !r.issues.length) { console.log('■ revise: 검토 통과, 고칠 것 없음'); continue; }
      console.log('■ revise');
      await engineStage({ stage: 'revise', T, job, o, engine, model, out: 'unit.json', label: `revise-${Date.now()}` });
    }
  }
  console.log(`\n완료: ${rel(T.work)} — 확인 후 node pipeline/run.mjs publish ${T.target}`);
}

/* ------------------------------------------------------------ publish */

function renameRefs(md, map) {
  return md.replace(/\[\[(?:([a-z0-9][a-z0-9-]*):)?([a-z][a-z0-9._-]*)(\|[^\]\n]*)?\]\]/g, (m, s, id, lab) => (!s && map.has(id) ? `[[${map.get(id)}${lab || ''}]]` : m));
}

// The V1-converted unit stays readable as <id>-v1: its entity ids get a v1- prefix (they are not persisted anywhere),
// page ids stay (progress/ink are keyed by page), and keyAs keeps the old unit id for those keys.
function archiveV1(unit, newId) {
  const map = new Map((unit.entities || []).map(e => [e.id, 'v1-' + e.id]));
  const walk = (x) => {
    if (Array.isArray(x)) return x.map(walk);
    if (!isObj(x)) return typeof x === 'string' ? renameRefs(x, map) : x;
    const o = {};
    for (const [k, v] of Object.entries(x)) {
      if (k === 'ref' && typeof v === 'string' && map.has(v)) o[k] = map.get(v);
      else if ((k === 'about' || k === 'uses') && Array.isArray(v)) o[k] = v.map(i => map.get(i) || i);
      else o[k] = walk(v);
    }
    return o;
  };
  const out = walk(unit);
  out.entities = (out.entities || []).map(e => Object.assign({}, e, { id: map.get(e.id) || e.id }));
  out.id = newId;
  out.title = `${unit.title} (V1)`;
  return out;
}

async function publish(T, o) {
  const job = loadJob(T, o);
  const c = await checkUnit(T);
  if (c.errors.length) { printCheck(c); throw new Fail('unit.json에 오류가 있어 게시하지 않습니다'); }
  const unit = readWorkJSON(T, 'unit.json');
  // The draft's ids were checked against every unit except T.uid (which it replaces), so it is published as T.uid.
  const id = T.uid;
  const dir = sourceDir(T.sid);
  const srcPath = path.join(dir, 'source.json');
  if (!fs.existsSync(srcPath)) throw new Fail(`content/${T.sid}/source.json이 없습니다(새 자료는 source.json과 library.json 항목을 먼저 만드세요)`);
  const src = readJSON(srcPath);
  const k = src.units.findIndex(u => u.id === id);
  const entry = { id, title: unit.title.replace(/\$/g, ''), file: `${id}.json`, status: job.sections ? 'partial' : 'complete' };
  // write through a journal so a failed final validation leaves content/ exactly as it was
  const journal = new Map();
  const put = (p, obj) => { if (!journal.has(p)) journal.set(p, fs.existsSync(p) ? fs.readFileSync(p) : null); writeJSON(p, obj); };
  if (k >= 0) {
    const old = readJSON(path.join(dir, src.units[k].file));
    if (old.origin && old.origin.kind === 'v1-migrated') {
      const aid = `${id}-v1`;
      if (src.units.some(u => u.id === aid)) throw new Fail(`${aid}가 이미 있습니다`);
      put(path.join(dir, `${aid}.json`), archiveV1(old, aid));
      const arch = { id: aid, title: `${src.units[k].title} (V1)`, file: `${aid}.json`, status: src.units[k].status, keyAs: src.units[k].keyAs || id, archived: true };
      src.units.splice(k, 1, entry, arch);
      if (src.legacy) for (const t of Object.keys(src.legacy)) if (src.legacy[t] === id) src.legacy[t] = aid;
      console.log(`V1 단원을 ${aid}로 보관했습니다(진도·필기 유지)`);
    } else src.units.splice(k, 1, entry);
  } else src.units.push(entry);
  unit.id = id;
  unit.origin.reviewedAt = fs.existsSync(path.join(T.work, 'review.json')) ? new Date().toISOString().slice(0, 10) : undefined;
  if (!unit.origin.reviewedAt) delete unit.origin.reviewedAt;
  put(path.join(dir, `${id}.json`), unit);
  put(srcPath, src);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'validate.mjs')], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(r.stdout.split('\n').slice(-4).join('\n'));
  if (r.status !== 0) {
    for (const [p, buf] of journal) { if (buf === null) fs.rmSync(p, { force: true }); else fs.writeFileSync(p, buf); }
    console.log(r.stdout.split('\n').filter(l => /✗/.test(l)).slice(0, 20).join('\n'));
    throw new Fail('게시 후 전체 검증 실패 — 변경을 되돌렸습니다');
  }
  job.publishedAt = new Date().toISOString(); job.publishedAs = id; saveJob(T, job);
  console.log(`게시: content/${T.sid}/${id}.json`);
}

function status(T) {
  const has = (f) => fs.existsSync(path.join(T.work, f));
  if (!has('job.json')) return console.log(`${T.target}: 작업 없음`);
  const job = readJSON(path.join(T.work, 'job.json'));
  console.log(`${T.target}  원문 ${job.pdfs.length}개${job.sections ? ' (§' + job.sections.join(', §') + ')' : ''}`);
  console.log(`  analyze ${has('analysis.json') ? '✓' : '·'}  design ${has('plan.json') ? '✓' : '·'}`);
  if (has('plan.json')) {
    const plan = readJSON(path.join(T.work, 'plan.json'));
    console.log(`  write ${plan.batches.map(b => `${b.id}${has(path.join('pages', b.id + '.json')) ? '✓' : '·'}`).join(' ')}  (${planPages(plan).length}페이지 계획)`);
  }
  console.log(`  unit ${has('unit.json') ? '✓' : '·'}  review ${has('review.json') ? readJSON(path.join(T.work, 'review.json')).verdict : '·'}  게시 ${job.publishedAt ? job.publishedAs + ' @ ' + job.publishedAt.slice(0, 10) : '·'}`);
  const cost = job.history.reduce((s, h) => s + (h.cost || 0), 0);
  console.log(`  엔진 호출 ${job.history.length}회 · ${Math.round(job.history.reduce((s, h) => s + h.ms, 0) / 60000)}분${cost ? ` · API 환산 $${cost.toFixed(2)}` : ''}`);
}

/* ------------------------------------------------------------ main */

const A = parseArgs(process.argv.slice(2));
try {
  const [cmd, a1, a2] = A._;
  if (cmd === 'check') {
    const T = parseTarget(a2);
    const job = loadJob(T, A.o);
    const r = await runCheck(a1, T, job, A.o);
    printCheck(r);
    process.exit(r.errors.length ? 1 : 0);
  } else if (cmd === 'publish') await publish(parseTarget(a1), A.o);
  else if (cmd === 'status') status(parseTarget(a1));
  else if (cmd && cmd.includes('/')) await run(parseTarget(cmd), A.o);
  else {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 11).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  if (e instanceof Fail) { console.error(`✗ ${e.message}`); process.exit(e.code); }
  throw e;
}
