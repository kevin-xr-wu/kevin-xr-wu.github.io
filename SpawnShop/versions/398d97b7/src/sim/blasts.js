// Spots on the ground that are about to hurt whoever is in them. Each one is marked first, so
// you can get out of the way: where a toad comes down, what a beaten imp leaves, and vents. Some
// of a boss's leave a puddle or a web, which hold you back like any other mud for as long as they're
// there, or brambles, which scratch whoever is in them. And some let something out.

import { companionsOf } from './companions.js';
import { createMonster } from './monsters.js';
import { spit } from './shots.js';

// `damage` is for you and whoever is with you, and `burn` for monsters. If it belongs to a
// monster, beating that one in time (`by`) stops it. `warned` is how long the mark is there.
// `from` is where what comes down there was thrown, and `air` how long it flies. `leaves` is how many
// seconds its puddle stays, and `sharp` how much that hurts, if it's brambles and not mud. `burst`
// is what comes out of it: `count` of a `shot` in every direction, or a monster of a `kind`, if there
// are fewer than `most`. Nothing happens in its `holes`, which are `hole` wide to each side.
export function markBlast(run, { x, y, area, wait, damage = 0, burn = 0, by = null, look, from = null, air = wait, leaves = 0, sharp = 0, burst = null, holes = null, hole = 0 }) {
  run.blasts.push({ x, y, area, wait, warned: wait, damage, burn, by, look, from, air, leaves, sharp, burst, holes, hole, over: false });
}

// In a hole you're safe as soon as your feet are.
const isInHole = ({ holes, hole }, { x, y }) => holes !== null && holes.some((one) => Math.hypot(one.x - x, one.y - y) <= hole);

const isIn = (puddle, { x, y }) => Math.hypot(puddle.x - x, puddle.y - y) < puddle.area;

export function stepPuddles(run, dt, land) {
  if (run.puddles.length === 0) return;
  for (const puddle of run.puddles) {
    puddle.left -= dt;
    if (puddle.damage > 0) for (const body of [run.player, ...companionsOf(run)]) if (isIn(puddle, body)) land(run, body, puddle);
  }
  run.puddles = run.puddles.filter(({ left }) => left > 0);
}

export const inPuddle = ({ puddles }, body) => puddles.some((one) => one.damage === 0 && isIn(one, body));

function burstOpen(run, blast) {
  const { by, burst, x, y } = blast;
  if (burst.kind) {
    if (run.monsters.length + run.called.length - 1 >= burst.most) return; // the boss doesn't count
    run.called.push(createMonster(burst.kind, x, y, run.rng, { strength: run.floor.strength }));
    run.events.push({ type: 'called', x, y });
    return;
  }
  const first = run.rng() * Math.PI * 2;
  for (let i = 0; i < burst.count; i++) {
    const angle = first + (i / burst.count) * Math.PI * 2;
    spit(run, by, { dirX: Math.cos(angle), dirY: Math.sin(angle) }, burst.shot, blast);
  }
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
    const { x, y, area, damage, burn, look, leaves, sharp, burst, holes, hole } = blast;
    run.events.push({ type: 'blast', x, y, size: area, look, holes, hole });
    if (damage > 0) {
      for (const body of [run.player, ...companionsOf(run)]) {
        if (Math.hypot(body.x - x, body.y - y) <= area + body.radius / 2 && !isInHole(blast, body)) land(run, body, blast);
      }
    }
    if (leaves > 0) run.puddles.push({ x, y, area, left: leaves, damage: sharp, look });
    if (burst) burstOpen(run, blast);
    if (burn > 0) scorch(run, x, y, { area, damage: burn, knockback: 60, look });
  }
  run.blasts = run.blasts.filter(({ wait }) => wait > 0);
}
