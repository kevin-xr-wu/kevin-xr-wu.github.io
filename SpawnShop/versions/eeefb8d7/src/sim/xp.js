// XP and levels.

import { LEVELS } from '../data/levels.js';

// XP needed to get from `level` to the next one.
export function xpToNext(level) {
  return Math.round(LEVELS.first * LEVELS.growth ** (level - 1));
}

export function gainXp(run, amount) {
  run.xp += amount;
  while (run.xp >= xpToNext(run.level)) {
    run.xp -= xpToNext(run.level);
    run.level++;
    run.picks++;
    run.events.push({ type: 'level', x: run.player.x, y: run.player.y });
  }
}
