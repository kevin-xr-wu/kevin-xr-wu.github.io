// The speed test. Keeps the floor full of monsters, knives and pickups, with a pet that has both
// its attacks, your knives doing all they can, and nobody hurt, so the slowest case can be measured
// for as long as you like.

import { TILE, isSolid, tileCentre } from './map.js';
import { canReach } from './paths.js';
import { createMonster } from './monsters.js';
import { drop } from './pickups.js';
import { launch } from './weapons.js';
import { workOutStrength } from './strength.js';
import { companionsOf, createCompanion } from './companions.js';

const KNIVES = 200;
const PICKUPS = 300;
const TOP_LEVEL = 12;
const add = (stat, by = 1) => ({ stat, add: by });
const EVERYTHING = [
  add('count', 4), add('returns'), add('jumps', 3), add('special', 2), add('pin'), add('haste', 0.5), { stat: 'knock', times: 2.5 },
];

export function fillRun(run, count) {
  const { player, rng } = run;
  player.safe = Infinity;
  run.spawnWait = Infinity;
  run.pet ??= createCompanion('bear', player.x, player.y, run.stats, { level: TOP_LEVEL, rng });
  for (const body of companionsOf(run)) body.safe = Infinity;
  if (run.changes !== EVERYTHING) {
    run.changes = EVERYTHING;
    workOutStrength(run);
  }
  while (run.monsters.length < count) {
    const spot = randomSpot(run);
    const monster = createMonster('goblin', spot.x, spot.y, rng);
    monster.hp = 200;
    run.monsters.push(monster);
  }
  while (run.projectiles.length < KNIVES) {
    const angle = rng() * Math.PI * 2;
    const spot = randomSpot(run);
    launch(run, run.hand.now, spot, angle, { look: 'knife' });
    run.projectiles.at(-1).pierce = 5;
  }
  while (run.pickups.length < PICKUPS) {
    const spot = randomSpot(run);
    const x = spot.x + (rng() - 0.5) * TILE;
    const y = spot.y + (rng() - 0.5) * TILE;
    drop(run, 'oak-wood', 1, x, y);
  }
}

// Open ground around the player, so nearly everything is on screen at once.
function randomSpot(run) {
  const { map, player, rng, paths } = run;
  for (;;) {
    const tx = Math.floor((player.x + (rng() - 0.5) * 520) / TILE);
    const ty = Math.floor((player.y + (rng() - 0.5) * 400) / TILE);
    const spot = tileCentre(tx, ty);
    if (!isSolid(map, tx, ty) && canReach(paths, map, spot.x, spot.y)) return spot;
  }
}
