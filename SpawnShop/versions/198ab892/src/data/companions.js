// What pets and allies have in common: how they grow, fight and recover. Distances are in
// game pixels, times in seconds, speeds in game pixels a second.

import { ALLIES } from './allies.js';
import { PETS } from './pets.js';

export const COMPANIONS = { ...PETS, ...ALLIES };

export const COMPANION = {
  // XP for the first level up, and how much more each one after that needs. They get as
  // much from a gem as you do, and level up about half as often. It never stops the game.
  first: 40,
  growth: 1.8,
  // What they gain with every level, as a part of what they start with.
  grow: { hp: 0.4, damage: 0.7 },
  subclassAt: 5, // the one level that stops the game: you pick what they become

  hurry: 1.2, // how much faster than you they are when they have to catch up

  // The three parts of an attack, one for each of its pictures. It hurts during the
  // strike, and they stand still for a close one until that's over.
  attack: { windUp: 0.12, strike: 0.1, recover: 0.12 },
  inside: 5, // how far into their reach they let a monster come before they step back
  backOff: 0.6, // how fast they do that, next to their usual speed

  safeTime: 0.8, // nothing can hurt them for this long after a hit
  safeAfterRevive: 2.5,
  restAfter: 4, // this long after their last hit they start to recover
  rest: 0.03, // of their max HP a second
};
