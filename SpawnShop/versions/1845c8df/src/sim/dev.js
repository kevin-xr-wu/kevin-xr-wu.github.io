// What the dev tab does to the run you're in. Nothing else in the rules knows about it.

import { CHEATS } from '../data/dev.js';
import { resourcesOf } from '../data/resources.js';
import { gainResource } from './bag.js';
import { companionsOf, createCompanion, grow } from './companions.js';
import { SEEN } from './explore.js';
import { enterFloor } from './floor.js';
import { hurtMonster } from './monsters.js';
import { bringPet } from './pets.js';
import { workOutStrength } from './strength.js';

const CHANGES = Object.values(CHEATS).flatMap(({ changes = [] }) => changes);

// Call it before every step, with { unhurt: true, … }.
export function applyCheats(run, on, dt) {
  if (on.frozen) run.oxygen += dt;
  for (const body of [run.player, ...companionsOf(run)]) {
    if (on.unhurt) body.safe = Infinity;
    else if (body.safe === Infinity) body.safe = 0;
  }
  const wanted = Object.keys(CHEATS).flatMap((id) => (on[id] ? CHEATS[id].changes ?? [] : []));
  const now = run.changes.filter((change) => CHANGES.includes(change));
  if (wanted.length === now.length && wanted.every((change) => now.includes(change))) return;
  run.changes = [...run.changes.filter((change) => !CHANGES.includes(change)), ...wanted];
  workOutStrength(run);
  for (const body of companionsOf(run)) grow(body, run.stats);
}

// `id` is one of the floor's stages, or null for a floor that is one large map.
export function goTo(run, name, id) {
  run.player.hop = null;
  enterFloor(run, name, id);
  run.events.push({ type: 'floor' });
}

// It takes the place of the one you have.
export function givePet(run, kind) {
  const { player, stats, rng, floor } = run;
  run.pet = createCompanion(kind, player.x, player.y, stats, { level: floor.pets?.level ?? 1, rng });
  bringPet(run);
}

// Some of everything this floor has.
export function fillBag(run, count) {
  for (const { id } of resourcesOf(run.floor.name)) gainResource(run, id, count);
}

export function addOxygen(run, seconds) {
  run.oxygen += seconds;
  run.tank = Math.max(run.tank, run.oxygen);
}

export function leaveOxygen(run, seconds) {
  run.oxygen = seconds;
}

export function heal(run) {
  for (const body of [run.player, ...companionsOf(run)]) body.hp = body.maxHp;
}

// The hidden ladders and everything else on this floor go on the minimap too, and like all
// you've seen, the ground and the ladders stay there.
export function showMap(run) {
  const { seen, ladders, chests, levers, wild, forage, key } = run;
  seen.tiles.fill(SEEN);
  seen.changes++;
  for (const mark of [...ladders, ...chests, ...levers, ...wild, ...forage]) mark.found = true;
  const { found } = run.known[key];
  for (const { hidden, spot } of ladders) if (hidden && !found.includes(spot)) found.push(spot);
}

// They drop what they always do.
export function defeatAll(run) {
  for (const monster of run.monsters) hurtMonster(run, monster, monster.hp, 0, 1, 0);
}

// To see it get angry, and then to beat it.
export function weakenBoss(run) {
  if (!run.boss) return;
  const { hp, fullHp } = run.boss;
  run.boss.hp = hp > fullHp / 2 ? Math.ceil(fullHp / 2) : Math.ceil(fullHp / 50);
}

export function callElite(run) {
  run.eliteAt = run.time;
  run.spawnWait = 0;
}

export function fall(run) {
  run.player.hp = 0;
}
