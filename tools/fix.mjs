// Deterministic, idempotent normalizations applied by `validate --fix` and by the migration.
// Only fills in what is missing — existing ids are never renamed (they anchor progress, ink, supplements).

export function assignBlockIds(unit) {
  let changed = 0;
  for (const part of unit.parts || []) {
    for (const pg of part.pages || []) {
      const blocks = pg.blocks || [];
      const used = new Set(blocks.map(b => b && b.id).filter(Boolean));
      let k = 1;
      blocks.forEach((b, i) => {
        if (!b || typeof b !== 'object' || b.id) return;
        while (used.has(`b${k}`)) k++;
        used.add(`b${k}`);
        const { type, ...rest } = b;
        blocks[i] = { type, id: `b${k}`, ...rest }; // keep "type, id" first for readability
        changed++;
      });
    }
  }
  return changed;
}
