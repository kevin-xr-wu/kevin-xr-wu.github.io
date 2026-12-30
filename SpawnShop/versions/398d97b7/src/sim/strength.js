// Your numbers: what you start with, and what your gear does to them.

import { STATS } from '../data/stats.js';
import { handFrom } from './hand.js';
import { workOut } from './stats.js';

// Call it whenever `run.changes`, `run.worn` or what you've opened changes.
export function workOutStrength(run) {
  const { player } = run;
  run.stats = workOut(STATS, run.changes);
  run.hand.now = handFrom(run.worn.weapon.id, run.stats);

  // More max HP comes filled.
  const maxHp = run.stats.maxHp + run.stats.feast * run.opened;
  player.hp += Math.max(0, maxHp - player.maxHp);
  player.maxHp = maxHp;
}
