// Spots on the ground that are about to hurt whoever is in them. Each one is marked first, so
// you can get out of the way: where a toad comes down, what a beaten imp leaves, and vents.

import { companionsOf } from './companions.js';

// `damage` is for you and whoever is with you, and `burn` for monsters. If it belongs to a
// monster, beating that one in time (`by`) stops it. `warned` is how long the mark is there.
export function markBlast(run, { x, y, area, wait, damage = 0, burn = 0, by = null, look }) {
  run.blasts.push({ x, y, area, wait, warned: wait, damage, burn, by, look, over: false });
}

// `land` hurts you or whoever is with you, and `scorch` the monsters around a spot.
export function stepBlasts(run, dt, land, scorch) {
  if (run.blasts.length === 0) return;
  for (const blast of run.blasts) {
    if (blast.over || blast.by?.hp <= 0) {
      blast.wait = -1;
      continue;
    }
    blast.wait -= dt;
    if (blast.wait > 0) continue;
    const { x, y, area, damage, burn, look } = blast;
    run.events.push({ type: 'blast', x, y, size: area, look });
    if (damage > 0) {
      for (const body of [run.player, ...companionsOf(run)]) {
        if (Math.hypot(body.x - x, body.y - y) <= area + body.radius / 2) land(run, body, blast);
      }
    }
    if (burn > 0) scorch(run, x, y, { area, damage: burn, knockback: 60, look });
  }
  run.blasts = run.blasts.filter(({ wait }) => wait > 0);
}
