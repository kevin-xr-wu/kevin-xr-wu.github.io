// Which first-time hint to show. They never stop the game. The save remembers the ones you've
// seen, so none of them comes back.

import { HINTS } from '../data/hints.js';

export const ALL_SEEN = Object.freeze(Object.fromEntries(Object.keys(HINTS).map((id) => [id, 1])));

// For one visit to the town or one trip. `seen` is what the save remembers, and `trips` how many
// you've finished.
export function createHints(seen, place, trips = 0) {
  return { seen: { ...seen }, place, trips, now: place === HINTS.move.place && !seen.move ? 'move' : null, until: Infinity };
}

// Moves the hints on by one step, once you've started. Gives the id of one that is done or has
// just come up, for the save to remember, or null.
export function stepHints(hints, run) {
  if (hints.now === 'move') {
    if (!run.player.moving) return null;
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

const nextByTime = ({ seen, place, trips }, { time }) =>
  Object.keys(HINTS).find((id) => HINTS[id].place === place && !seen[id] && trips >= (HINTS[id].trips ?? 0) && time >= HINTS[id].after) ?? null;

const isAtLadder = ({ player, ladders }) => ladders.some(({ x, y, path }) => !path && Math.hypot(x - player.x, y - player.y) < HINTS.stand.near);
