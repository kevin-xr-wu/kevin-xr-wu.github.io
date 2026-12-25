// The speed test. Keeps the floor full of monsters, knives and pickups, with every
// weapon at its top level, a pet and all three allies with both their attacks, and nobody
// hurt, so the slowest case can be measured for as long as you like.

import { TILE, isSolid, tileCentre } from './map.js';
import { canReach } from './paths.js';
import { createMonster } from './monsters.js';
import { launch } from './weapons.js';
import { applyPerks } from './perks.js';
import { companionsOf, createCompanion } from './companions.js';
import { ALLIES } from '../data/allies.js';
import { WEAPONS } from '../data/weapons.js';

const KNIVES = 200;
const PICKUPS = 300;
const TOP_LEVEL = 12; // about where a long run ends

export function fillRun(run, count) {
  const { player, rng } = run;
  player.safe = Infinity;
  run.spawnWait = Infinity;
  const join = (kind) => createCompanion(kind, player.x, player.y, run.stats, { level: TOP_LEVEL, rng });
  run.pet ??= join('bear');
  if (run.allies.length === 0) run.allies = Object.keys(ALLIES).map(join);
  for (const body of companionsOf(run)) body.safe = Infinity;
  if (run.weapons.length < Object.keys(WEAPONS).length) {
    for (const [kind, { levels }] of Object.entries(WEAPONS)) run.perks[kind] = levels.length;
    applyPerks(run);
  }
  while (run.monsters.length < count) {
    const spot = randomSpot(run);
    const monster = createMonster('goblin', spot.x, spot.y, rng);
    monster.hp = 200;
    monster.xp = 0; // no gems and no levels: the count below stays the same
    run.monsters.push(monster);
  }
  while (run.projectiles.length < KNIVES) {
    const angle = rng() * Math.PI * 2;
    const spot = randomSpot(run);
    launch(run, run.weapons[0].now, spot.x, spot.y, Math.cos(angle), Math.sin(angle));
    run.projectiles.at(-1).pierce = 5;
  }
  while (run.pickups.length < PICKUPS) {
    const spot = randomSpot(run);
    const x = spot.x + (rng() - 0.5) * TILE;
    const y = spot.y + (rng() - 0.5) * TILE;
    run.pickups.push({ kind: 'gem', x, y, fromX: x, fromY: y, xp: 0, gold: 0, speed: 0 });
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
