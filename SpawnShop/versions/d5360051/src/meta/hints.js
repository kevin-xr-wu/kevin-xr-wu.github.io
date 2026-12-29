// Which first-run hint to show. They never stop the game. The save remembers the ones you've
// seen, so none of them comes back.

import { HINTS } from '../data/hints.js';

export const ALL_SEEN = Object.freeze(Object.fromEntries(Object.keys(HINTS).map((id) => [id, 1])));

// `seen` is what the save remembers.
export function createHints(seen) {
  return { seen: { ...seen }, now: seen.move ? null : 'move', until: Infinity };
}

// Moves the hints on by one step of a run you've started. Gives the id of one that is done or
// has just come up, for the save to remember, or null.
export function stepHints(hints, run) {
  if (hints.now === 'move') {
    hints.now = null;
    hints.seen.move = 1;
    return 'move';
  }
  if (run.over || run.time >= hints.until) hints.now = null;
  if (run.over) return null;
  const next = isAtLadder(run) && !hints.seen.stand ? 'stand' : hints.now ? null : nextByTime(hints, run);
  if (!next) return null;
  hints.now = next;
  hints.until = run.time + HINTS[next].lasts;
  hints.seen[next] = 1;
  return next;
}

const nextByTime = ({ seen }, { time }) => Object.keys(HINTS).find((id) => !seen[id] && time >= HINTS[id].after) ?? null;

const isAtLadder = ({ player, ladders }) => ladders.some(({ x, y, path }) => !path && Math.hypot(x - player.x, y - player.y) < HINTS.stand.near);
