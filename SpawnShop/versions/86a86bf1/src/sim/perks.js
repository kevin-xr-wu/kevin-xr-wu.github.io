// Picking 1 of 3 at every level up. `run.perks` counts how often each has been
// picked, and everything a perk does is worked out from those counts. A pet or an ally
// stops the run once, to pick 1 of 2 subclasses.

import { LEVELS } from '../data/levels.js';
import { PERKS } from '../data/perks.js';
import { PLAYER } from '../data/player.js';
import { STATS } from '../data/stats.js';
import { workOut } from './stats.js';
import { knifeFrom } from './knife.js';
import { become, canChoose, companionsOf, describeSubclass, grow, subclassesOf } from './companions.js';

const CHOICES = 3;

export function availablePerks(run) {
  return Object.keys(PERKS).filter((id) => (run.perks[id] ?? 0) < PERKS[id].levels.length);
}

// What the next pick of a perk does, for its card.
export function describePerk(run, id) {
  const { name, group, levels } = PERKS[id];
  const level = (run.perks[id] ?? 0) + 1;
  return { name, group, text: levels[level - 1].text, level, most: levels.length };
}

// The ones you have, for the pick screen.
export function describeOwned(run) {
  return Object.entries(PERKS)
    .filter(([id]) => run.perks[id] > 0)
    .map(([id, { name, group, levels }]) => ({ name, group, level: run.perks[id], most: levels.length }));
}

// The random knife perks that a node starts you with.
export function practise(run, count) {
  for (let i = 0; i < count; i++) {
    const open = availablePerks(run).filter((id) => PERKS[id].group === 'knife');
    const id = open[Math.floor(run.rng() * open.length)];
    if (id) run.perks[id] = (run.perks[id] ?? 0) + 1;
  }
}

// What's on the cards right now, and the level they are for.
export function describeOffer(run) {
  const { offer, offerFor } = run;
  if (offerFor) return { kind: offerFor.kind, level: offerFor.level, cards: offer.map((id) => describeSubclass(offerFor, id)) };
  return { kind: null, level: run.level - run.picks + 1, cards: offer.map((id) => describePerk(run, id)) };
}

// Opens a choice if one is waiting, yours first. The run stands still until choosePerk
// answers it.
export function offerPerks(run) {
  if (run.offer) return;
  const left = run.picks > 0 ? availablePerks(run) : [];
  if (left.length === 0) {
    if (run.picks > 0) applyPerks(run); // you have everything, but a level still makes you stronger
    run.picks = 0;
    run.offerFor = companionsOf(run).find(canChoose) ?? null;
    if (run.offerFor) run.offer = subclassesOf(run.offerFor);
    return;
  }
  run.offerFor = null;
  run.offer = [];
  while (run.offer.length < CHOICES && left.length > 0) {
    run.offer.push(...left.splice(Math.floor(run.rng() * left.length), 1));
  }
}

export function choosePerk(run, index) {
  const id = run.offer?.[index];
  if (!id) return false;
  run.offer = null;
  const { offerFor } = run;
  if (offerFor) {
    become(offerFor, id);
    offerFor.grownAt = run.time;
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

// Works out all your numbers. Call it whenever a perk or your level changes.
export function applyPerks(run) {
  const { perks, player } = run;
  const picked = Object.keys(perks).flatMap((id) => PERKS[id].levels.slice(0, perks[id]).flatMap(({ changes }) => changes));
  const grown = Array(run.level - 1).fill(LEVELS.grow).flat();
  run.stats = workOut(STATS, [...run.upgrades, ...picked, ...grown]);
  run.knife.now = knifeFrom(run.stats);

  // More max HP comes filled.
  const maxHp = run.stats.maxHp + run.stats.feast * run.opened;
  player.hp += Math.max(0, maxHp - player.maxHp);
  player.maxHp = maxHp;
}
