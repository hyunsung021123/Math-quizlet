// app/viz/kinds/sandbox.js — parent side of the "sandbox" kind (AI-written custom figure code).
//
// The code never runs in the viewer. app/viz/index.js embeds app/viz/sandbox.html as
//   <iframe sandbox="allow-scripts" src=".../sandbox.html">   (never allow-same-origin → opaque origin)
// That page has its own CSP (connect-src 'none', no images/frames/workers; scripts/styles/fonts only from the pinned
// KaTeX directory on jsDelivr) and refuses to run unless its origin is opaque. A srcdoc iframe is NOT used: it would
// inherit index.html's CSP, which (correctly) forbids inline scripts and eval.
//
// Protocol: frame → {mq:'ready'}; parent → sandboxInit(spec, nonce); frame → {mq:nonce, type:'height'|'error', …}.
// Pure (no DOM): importable in Node.
import { COLORS } from '../core.js';
import { seedOf } from '../geom.js';

export const KATEX_BASE = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
export const SANDBOX_PAGE = 'sandbox.html'; // relative to app/viz/
export const SANDBOX_HEIGHT = { min: 80, max: 1200, default: 360, clampMin: 60, clampMax: 1600 };

/** The init message posted to the frame once it says it is ready. Everything in it is public content. */
export function sandboxInit(spec, nonce) {
  const params = spec && spec.params && typeof spec.params === 'object' && !Array.isArray(spec.params) ? spec.params : {};
  return {
    type: 'init',
    nonce: String(nonce || ''),
    code: spec && typeof spec.code === 'string' ? spec.code : '',
    params: JSON.parse(JSON.stringify(params)),
    seed: seedOf(spec && spec.seed != null ? spec.seed : 1),
    colors: Object.assign({}, COLORS),
  };
}

/** Initial iframe height (px) before the frame reports its real height. */
export function sandboxHeight(spec) {
  const h = spec && typeof spec.height === 'number' && Number.isFinite(spec.height) ? spec.height : SANDBOX_HEIGHT.default;
  return Math.max(SANDBOX_HEIGHT.min, Math.min(SANDBOX_HEIGHT.max, Math.round(h)));
}
