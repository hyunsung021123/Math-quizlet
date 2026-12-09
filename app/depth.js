// Depth modes (docs/v2/DESIGN.md §3 깊이). Pure functions — the same content, unfolded differently.
//   skim  : only core pages are in the page sequence; non-core blocks start folded
//   study : every page; rigor blocks start folded                         (default)
//   rigor : every page; everything unfolded
export const DEPTHS = ['skim', 'study', 'rigor'];

export function blockOpen(layer, depth) {
  const l = layer || 'core';
  if (depth === 'rigor') return true;
  if (depth === 'study') return l !== 'rigor';
  return l === 'core';
}

export function inSequence(page, depth) {
  return depth !== 'skim' || (page.layer || 'core') === 'core';
}

// Next/previous position in the flat page list under a depth mode. A page reached through the rail
// may itself be outside the sequence (e.g. an example page in skim mode); stepping still works from it.
export function step(flat, i, dir, depth) {
  for (let j = i + dir; j >= 0 && j < flat.length; j += dir) if (inSequence(flat[j].page, depth)) return j;
  return -1;
}

export function sequence(flat, depth) {
  return flat.filter(x => inSequence(x.page, depth)).map(x => x.i);
}
