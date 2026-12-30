// How whoever is with you gets stronger, fights and recovers. That's only a pet for now: the
// allies went on 2026-12-29, and are in the history of this repo at d536005. Distances are in game
// pixels, times in seconds, speeds in game pixels a second.

import { PETS } from './pets.js';

export const COMPANIONS = { ...PETS };

export const COMPANION = {
  // How strong one is goes by its level, which is that of the floor you found it on. This is what
  // each level adds, as a part of what it starts with.
  grow: { hp: 0.4, damage: 0.7 },
  subclassAt: 5, // from this level on it has a subclass

  hurry: 1.2, // how much faster than you they are when they have to catch up

  // The three parts of an attack. It hurts during the strike, and they stand still for a
  // close one until that's over.
  attack: { windUp: 0.12, strike: 0.1, recover: 0.12 },
  inside: 5, // how far into their reach they let a monster come before they step back
  backOff: 0.6, // how fast they do that, next to their usual speed

  safeTime: 0.8, // nothing can hurt them for this long after a hit
  safeAfterRevive: 2.5,
  restAfter: 4, // this long after their last hit they start to recover
  rest: 0.03, // of their max HP a second
};
