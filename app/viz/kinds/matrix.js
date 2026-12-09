// app/viz/kinds/matrix.js — matrices and highlightable tables (row operations, expansions, Cayley/DP tables).
// Cells, labels and notes are TeX by default; a string containing '$' is md. Ids (1-based, math convention):
//   r2 (row 2), c3 (column 3), r2c3 (cell), block ids, set names.
// Returns { html } built only from escaped text and KaTeX output.
import { mdInline, mathHtml } from '../../render/markup.js';
import { look, esc, colorOf, tint } from '../core.js';
import { makeRng, seedOf } from '../geom.js';

export function texCell(v) {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? String(v) : String(v);
  if (s.includes('$')) return mdInline(s);
  if (!s.trim()) return '';
  return mathHtml(s, false);
}

export function matrixEntries(spec, seed) {
  if (Array.isArray(spec.rows)) return spec.rows;
  const r = spec.random || {};
  const m = r.rows || 3, n = r.cols || 3, lo = Number.isInteger(r.min) ? r.min : -5, hi = Number.isInteger(r.max) ? r.max : 5;
  const rng = makeRng(seedOf(seed));
  return Array.from({ length: m }, () => Array.from({ length: n }, () => rng.int(lo, hi)));
}

const hlStyle = (c, bg = 0.16) => `--vz-c:${esc(colorOf(c))};--vz-cbg:${esc(tint(c, bg))}`;

export function render(spec, env) {
  const { st, frame, seed } = env;
  const base = matrixEntries(spec, seed);
  const rows = frame && Array.isArray(frame.rows) && frame.rows.length === base.length ? frame.rows : base;
  const m = rows.length, n = m ? rows[0].length : 0;
  const notes = frame && Array.isArray(frame.notes) ? frame.notes : (Array.isArray(spec.rowNotes) ? spec.rowNotes : null);
  const hasRowLab = Array.isArray(spec.rowLabels);
  const hasColLab = Array.isArray(spec.colLabels);
  const aug = Number.isInteger(spec.augment) && spec.augment >= 1 && spec.augment < n ? spec.augment : 0;
  const br = spec.brackets || (spec.grid ? 'none' : '(');

  // grid columns: [rowLab] [lbr] c1..ck [bar] ck+1..cn [rbr] [note]
  let col = 1;
  const colRowLab = hasRowLab ? col++ : 0;
  const colLbr = col++;
  const cellCol = [];
  for (let j = 1; j <= n; j++) {
    cellCol[j] = col++;
    if (aug && j === aug) col++; // bar column
  }
  const colBar = aug ? cellCol[aug] + 1 : 0;
  const colRbr = col++;
  const colNote = notes ? col++ : 0;
  const row0 = hasColLab ? 2 : 1;
  const gridRow = (i) => row0 + i - 1;

  // blocks → per-cell outline edges
  const edges = new Map(); // "i,j" -> [{side, color}]
  const blockLabels = [];
  const blockBg = new Map();
  for (const b of Array.isArray(spec.blocks) ? spec.blocks : []) {
    if (!b || !b.id || !Array.isArray(b.rows) || !Array.isArray(b.cols)) continue;
    const lk = look(st, b.id);
    const color = lk.hl || (lk.style && lk.style.color) || null;
    if (lk.hidden || !color) continue;
    const [r0, r1] = b.rows, [c0, c1] = b.cols;
    for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) {
      const k = i + ',' + j;
      if (!edges.has(k)) edges.set(k, []);
      const e = edges.get(k);
      if (i === r0) e.push(['t', color]);
      if (i === r1) e.push(['b', color]);
      if (j === c0) e.push(['l', color]);
      if (j === c1) e.push(['r', color]);
      blockBg.set(k, color);
    }
    const lab = lk.label !== undefined ? lk.label : b.label;
    if (lab) blockLabels.push({ i: r0, j: c1, html: texCell(lab), color });
  }

  const items = [];
  const style = (r, c, extra = '') => `grid-row:${r};grid-column:${c};${extra}`;
  if (hasColLab) {
    for (let j = 1; j <= n; j++) {
      const lk = look(st, `c${j}`);
      const t = spec.colLabels[j - 1];
      items.push(`<div class="vz-mx-collab${lk.hl ? ' vz-hl' : ''}${lk.dim ? ' vz-dim' : ''}" style="${style(1, cellCol[j], lk.hl ? hlStyle(lk.hl) : '')}">${texCell(t)}</div>`);
    }
  }
  for (let i = 1; i <= m; i++) {
    if (hasRowLab) {
      const lk = look(st, `r${i}`);
      const t = lk.label !== undefined ? lk.label : spec.rowLabels[i - 1];
      items.push(`<div class="vz-mx-rowlab${lk.hl ? ' vz-hl' : ''}${lk.dim ? ' vz-dim' : ''}" style="${style(gridRow(i), colRowLab, lk.hl ? hlStyle(lk.hl) : '')}">${texCell(t)}</div>`);
    }
    for (let j = 1; j <= n; j++) {
      const id = `r${i}c${j}`;
      const lk = look(st, id, [`r${i}`, `c${j}`]);
      const v = lk.label !== undefined ? lk.label : rows[i - 1][j - 1];
      const cls = ['vz-mx-cell'];
      let css = '';
      if (lk.hl) { cls.push('vz-hl'); css += hlStyle(lk.hl) + ';'; }
      else if (blockBg.has(i + ',' + j)) { cls.push('vz-in-block'); css += `--vz-cbg:${esc(tint(blockBg.get(i + ',' + j), 0.08))};`; }
      if (lk.dim) cls.push('vz-dim');
      if (lk.hidden) cls.push('vz-hidden');
      const e = edges.get(i + ',' + j);
      if (e) {
        const sh = e.map(([side, c]) => {
          const cc = esc(colorOf(c));
          return side === 't' ? `inset 0 2px 0 ${cc}` : side === 'b' ? `inset 0 -2px 0 ${cc}` : side === 'l' ? `inset 2px 0 0 ${cc}` : `inset -2px 0 0 ${cc}`;
        });
        css += `box-shadow:${sh.join(',')};`;
      }
      const bl = blockLabels.filter(b => b.i === i && b.j === j).map(b => `<span class="vz-mx-blab" style="color:${esc(colorOf(b.color))}">${b.html}</span>`).join('');
      items.push(`<div class="${cls.join(' ')}" data-id="${esc(id)}" style="${style(gridRow(i), cellCol[j], css)}">${texCell(v)}${bl}</div>`);
    }
    if (notes) {
      const lkn = look(st, `r${i}`);
      const t = notes[i - 1];
      items.push(`<div class="vz-mx-note${lkn.hl ? ' vz-hl' : ''}" style="${style(gridRow(i), colNote, lkn.hl ? hlStyle(lkn.hl) : '')}">${t == null ? '' : texCell(t)}</div>`);
    }
  }
  if (m) {
    const span = `${row0} / span ${m}`;
    if (br !== 'none') {
      items.push(`<div class="vz-br vz-br-l vz-br-${br === '(' ? 'paren' : br === '[' ? 'bracket' : 'vert'}" style="grid-row:${span};grid-column:${colLbr}"></div>`);
      items.push(`<div class="vz-br vz-br-r vz-br-${br === '(' ? 'paren' : br === '[' ? 'bracket' : 'vert'}" style="grid-row:${span};grid-column:${colRbr}"></div>`);
    }
    if (aug) items.push(`<div class="vz-mx-bar" style="grid-row:${span};grid-column:${colBar}"></div>`);
  }
  const left = spec.left != null ? `<div class="vz-mx-side">${texCell(spec.left)}</div>` : '';
  const right = spec.right != null ? `<div class="vz-mx-side">${texCell(spec.right)}</div>` : '';
  const html = `<div class="vz-mx-wrap">${left}<div class="vz-mx${spec.grid ? ' vz-mx-grid' : ''}" style="grid-template-columns:repeat(${col - 1},auto)">${items.join('')}</div>${right}</div>`;
  return { html };
}

