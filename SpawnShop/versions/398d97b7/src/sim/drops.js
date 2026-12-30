// What monsters and chests leave behind, from data/drops.js.

import { DROPS, TROPHIES } from '../data/drops.js';
import { MONSTERS } from '../data/monsters.js';
import { resourcesOf } from '../data/resources.js';
import { scatter } from './pickups.js';

// Which resource of this floor is meant by 'hunt', 'rare', 'hard' or 'soft'. None in the training room.
const idFor = ({ floor }, what) => resourcesOf(floor.name).find(({ kind, material }) => (material ?? kind) === what)?.id;

function leave(run, { x, y }, counts) {
  for (const [what, count] of Object.entries(counts)) {
    const id = idFor(run, what);
    if (id) scatter(run, id, count, x, y);
  }
}

export function dropFrom(run, monster) {
  if (monster.elite) {
    const { hunt, rare, rareChance } = DROPS.elite;
    return leave(run, monster, { hunt, rare: run.rng() < rareChance ? rare : 0 });
  }
  if (run.time < run.dropAt || run.rng() >= (DROPS.chance * MONSTERS[monster.kind].hp) / DROPS.hp) return;
  run.dropAt = run.time + DROPS.gap;
  leave(run, monster, { hunt: 1 });
}

export function dropFromBoss(run, boss) {
  leave(run, boss, DROPS.boss);
  if (TROPHIES[boss.kind]) scatter(run, TROPHIES[boss.kind], 1, boss.x, boss.y);
}

export const dropFromChest = (run, chest) => leave(run, chest, chest.rich ? DROPS.richChest : DROPS.chest);
