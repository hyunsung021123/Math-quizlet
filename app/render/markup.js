// Browser binding of shared/md.js: KaTeX for math, a pluggable renderer for [[refs]].
import { renderMd, renderInline, escapeHtml, toPlain } from '../../shared/md.js';

const KATEX_OPTS = { throwOnError: false, strict: 'ignore', trust: false, output: 'htmlAndMathml' };

export function mathHtml(tex, display) {
  const k = globalThis.katex;
  if (k) {
    try { return k.renderToString(tex, Object.assign({ displayMode: !!display }, KATEX_OPTS)); }
    catch (e) { /* fall through to source text */ }
  }
  return `<code class="math-src">${escapeHtml(display ? `$$${tex}$$` : `$${tex}$`)}</code>`;
}

let refRenderer = (r) => `<span class="ref">${escapeHtml(r.label || r.id)}</span>`;
export function setRefRenderer(fn) { refRenderer = fn; }

const hooks = { math: mathHtml, ref: (r) => refRenderer(r) };

export function md(src) { return renderMd(src, hooks); }
export function mdInline(src) { return renderInline(src, hooks); }
export function plain(src) { return toPlain(src); }
export { escapeHtml };
