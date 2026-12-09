// app/viz/kinds/formula.js — one typeset formula whose parts can be highlighted / dimmed / hidden /
// rewritten per frame (step-by-step algebra, "which term is which").
// parts: ["raw tex", {id, tex}, …] are concatenated; each {id} part is wrapped in \htmlClass{vz-…}{tex}.
// KaTeX is called with a trust function that admits *only* \htmlClass with our own class names, so authors'
// TeX cannot produce links, ids, styles or any other HTML. Hidden parts become \phantom{…} (layout stays put).
import { look, COLOR_NAMES, esc } from '../core.js';

const CLASS_RE = /^vz-[a-z0-9-]+(?: vz-[a-z0-9-]+)*$/;
const trust = (ctx) => ctx.command === '\\htmlClass' && typeof ctx.class === 'string' && CLASS_RE.test(ctx.class);

export function formulaTex(spec, st) {
  const parts = Array.isArray(spec.parts) ? spec.parts : [];
  return parts.map((p) => {
    if (typeof p === 'string') return p;
    if (!p || typeof p !== 'object') return '';
    const tex = String(p.tex == null ? '' : p.tex);
    if (p.id == null) return tex;
    const lk = look(st, String(p.id));
    const body = lk.label !== undefined ? String(lk.label) : tex;
    if (lk.hidden) return `{\\phantom{${body}}}`;
    const cls = ['vz-part'];
    const color = lk.hl || (lk.style && lk.style.color);
    if (color) cls.push('vz-hl', 'vz-c-' + (COLOR_NAMES.includes(color) ? color : 'accent'));
    if (lk.dim) cls.push('vz-dim');
    return `\\htmlClass{${cls.join(' ')}}{${body}}`;
  }).join(' ');
}

export function render(spec, env) {
  const tex = formulaTex(spec, env.st);
  const k = globalThis.katex;
  let html;
  if (k) {
    try {
      html = k.renderToString(tex, { displayMode: spec.display !== false, throwOnError: false, strict: 'ignore', trust, output: 'htmlAndMathml' });
    } catch (e) { html = null; }
  }
  if (!html) html = `<code class="math-src">${esc(tex)}</code>`;
  return { html: `<div class="vz-formula">${html}</div>` };
}
