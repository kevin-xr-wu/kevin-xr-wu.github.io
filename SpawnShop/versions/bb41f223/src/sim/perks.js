// Picking 1 of 3 at every level up. `run.perks` counts how often each has been
// picked, and everything a perk does is worked out from those counts. Whoever is with you
// levels up the same way, with picks of their own.

import { PERKS } from '../data/perks.js';
import { PLAYER } from '../data/player.js';
import { STATS } from '../data/stats.js';
import { WEAPONS } from '../data/weapons.js';
import { workOut } from './stats.js';
import { createWeapon, weaponAt } from './weapons.js';
import { availablePicks, companionsOf, describePick, grow, learn } from './companions.js';

const CHOICES = 3;

const mostOf = (id) => (WEAPONS[id] ? WEAPONS[id].levels.length : PERKS[id].most);

export function availablePerks(run) {
  return [...Object.keys(WEAPONS), ...Object.keys(PERKS)].filter((id) => (run.perks[id] ?? 0) < mostOf(id));
}

// What the next pick of a perk does, for its card.
export function describePerk(run, id) {
  const level = (run.perks[id] ?? 0) + 1;
  const weapon = WEAPONS[id];
  return {
    name: (weapon ?? PERKS[id]).name,
    text: weapon ? weapon.levels[level - 1].text : PERKS[id].text,
    level,
    most: mostOf(id),
    isWeapon: Boolean(weapon),
  };
}

// What's on the cards right now, and the level they are for.
export function describeOffer(run) {
  const { offer, offerFor } = run;
  if (offerFor) {
    const { kind, level, picks } = offerFor;
    return { kind, level: level - picks + 1, cards: offer.map((id) => describePick(offerFor, id)) };
  }
  return { kind: null, level: run.level - run.picks + 1, cards: offer.map((id) => describePerk(run, id)) };
}

// Opens a choice if a level up is waiting for one, yours first. The run
// stands still until choosePerk answers it.
export function offerPerks(run) {
  if (run.offer) return;
  if (run.picks > 0) {
    if (offer(run, null, availablePerks(run))) return;
    run.picks = 0; // you have everything
  }
  for (const body of companionsOf(run)) {
    if (body.picks === 0) continue;
    if (offer(run, body, availablePicks(body))) return;
    body.picks = 0;
  }
}

function offer(run, who, left) {
  if (left.length === 0) return false;
  run.offerFor = who;
  run.offer = [];
  while (run.offer.length < CHOICES && left.length > 0) {
    run.offer.push(...left.splice(Math.floor(run.rng() * left.length), 1));
  }
  return true;
}

export function choosePerk(run, index) {
  const id = run.offer?.[index];
  if (!id) return false;
  run.offer = null;
  const { offerFor } = run;
  if (offerFor) {
    learn(offerFor, id);
    offerFor.picks--;
    grow(offerFor, run.stats);
  } else {
    run.perks[id] = (run.perks[id] ?? 0) + 1;
    run.picks--;
    applyPerks(run);
  }
  for (const one of [run.player, ...companionsOf(run)]) one.safe = Math.max(one.safe, PLAYER.safeAfterPick);
  offerPerks(run);
  return true;
}

export function applyPerks(run) {
  const { perks, player, weapons } = run;
  const picked = Object.keys(PERKS).flatMap((id) => Array(perks[id] ?? 0).fill(PERKS[id].changes).flat());
  run.stats = workOut(STATS, [...run.upgrades, ...picked]);

  // More max HP comes filled.
  player.hp += Math.max(0, run.stats.maxHp - player.maxHp);
  player.maxHp = run.stats.maxHp;

  for (const kind of Object.keys(WEAPONS)) {
    if (!perks[kind]) continue;
    let weapon = weapons.find((one) => one.kind === kind);
    if (!weapon) weapons.push((weapon = createWeapon(kind)));
    weapon.now = weaponAt(kind, perks[kind], run.stats);
  }
}
