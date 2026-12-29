// What the dev tab does to the run you're in. Nothing else in the rules knows about it.

import { ALLIES } from '../data/allies.js';
import { CHEATS } from '../data/dev.js';
import { PERKS } from '../data/perks.js';
import { bringAllies } from './allies.js';
import { companionsOf, createCompanion, grow } from './companions.js';
import { SEEN } from './explore.js';
import { enterFloor } from './floor.js';
import { hurtMonster } from './monsters.js';
import { applyPerks } from './perks.js';
import { bringPet } from './pets.js';
import { gainXp, xpToNext } from './xp.js';

const CHANGES = Object.values(CHEATS).flatMap(({ changes = [] }) => changes);

// Call it before every step, with { unhurt: true, … }.
export function applyCheats(run, on, dt) {
  if (on.frozen) run.limit += dt;
  for (const body of [run.player, ...companionsOf(run)]) {
    if (on.unhurt) body.safe = Infinity;
    else if (body.safe === Infinity) body.safe = 0;
  }
  const wanted = Object.keys(CHEATS).flatMap((id) => (on[id] ? CHEATS[id].changes ?? [] : []));
  const now = run.upgrades.filter((change) => CHANGES.includes(change));
  if (wanted.length === now.length && wanted.every((change) => now.includes(change))) return;
  run.upgrades = [...run.upgrades.filter((change) => !CHANGES.includes(change)), ...wanted];
  applyPerks(run);
  for (const body of companionsOf(run)) grow(body, run.stats);
}

// `id` is one of the floor's stages, or null for a floor that is one large map.
export function goTo(run, name, id) {
  run.player.hop = null;
  enterFloor(run, name, id);
  run.events.push({ type: 'floor' });
}

export function addLevels(run, count) {
  for (let i = 0; i < count; i++) gainXp(run, xpToNext(run.level) - run.xp);
}

export function addCompanionLevels(run, count) {
  for (const body of companionsOf(run)) {
    body.level += count;
    body.grownAt = run.time;
    grow(body, run.stats);
  }
}

export function takeEveryPerk(run) {
  for (const [id, { levels }] of Object.entries(PERKS)) run.perks[id] = levels.length;
  applyPerks(run);
}

// A pet takes the place of the one you have. An ally you already have starts afresh.
export function giveCompanion(run, kind) {
  const { player, stats, rng, floor } = run;
  const isAlly = Object.hasOwn(ALLIES, kind);
  const body = createCompanion(kind, player.x, player.y, stats, { level: isAlly ? 1 : floor.pets?.level ?? 1, rng });
  if (isAlly) {
    run.allies = [...run.allies.filter((ally) => ally.kind !== kind), body];
    bringAllies(run);
  } else {
    run.pet = body;
    bringPet(run);
  }
}

export function addTime(run, seconds) {
  run.limit += seconds;
}

export function leaveTime(run, seconds) {
  run.limit = run.time + seconds;
}

export function heal(run) {
  for (const body of [run.player, ...companionsOf(run)]) body.hp = body.maxHp;
}

// The hidden ladders and everything else on this floor go on the minimap too, and like all
// you've seen, the ground and the ladders stay there.
export function showMap(run) {
  const { seen, ladders, chests, levers, wild, key } = run;
  seen.tiles.fill(SEEN);
  seen.changes++;
  for (const mark of [...ladders, ...chests, ...levers, ...wild]) mark.found = true;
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
