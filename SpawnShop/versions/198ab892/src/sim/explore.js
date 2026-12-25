// Finding your way: what you've seen of the floor, the chests and the ladder.

import { CHEST, LADDER } from '../data/run.js';
import { TILE, tileIndex } from './map.js';
import { chestGold } from './gold.js';
import { scatterGems } from './pickups.js';
import { healCompanions } from './companions.js';

const AROUND_MARK = 48; // so nothing is ever marked in the middle of nowhere

// What `seen.tiles` says about each square. Zero is one you've never seen.
export const SEEN = 1; // in this run
export const REMEMBERED = 2; // only in an earlier one

// `known` has the squares you saw in earlier runs, if there are any. `changes` goes
// up whenever there's something new, so the minimap knows when to redraw.
export function createSeen(map, known) {
  const tiles = new Uint8Array(map.cols * map.rows);
  known?.forEach((seen, tile) => {
    if (seen) tiles[tile] = REMEMBERED;
  });
  return { tiles, at: -1, changes: 0 };
}

// True if you've seen this spot, in this run or an earlier one.
export function knows(map, seen, { x, y }) {
  return seen.tiles[tileIndex(map, x, y)] > 0;
}

export function lookAround(run, view) {
  const { map, player, seen } = run;
  const { sight } = run.stats;
  for (const mark of [run.ladder, ...run.chests, ...run.wild]) {
    if (!mark || mark.found || !inSight(player, view, mark, sight)) continue;
    mark.found = true;
    reveal(map, seen, mark.x, mark.y, AROUND_MARK);
    seen.changes++;
  }
  lookFrom(run);
}

// Fills in the minimap around the player.
export function lookFrom({ map, seen, stats, player: { x, y } }) {
  const at = tileIndex(map, x, y);
  if (at === seen.at) return;
  seen.at = at;
  if (reveal(map, seen, x, y, stats.sight)) seen.changes++;
}

// Anything on your screen counts as seen, however wide the screen is.
function inSight(player, view, { x, y }, sight) {
  const onScreen = x > view.x && x < view.x + view.width && y > view.y && y < view.y + view.height;
  return onScreen || Math.hypot(x - player.x, y - player.y) < sight;
}

function reveal(map, seen, x, y, radius) {
  let anything = false;
  const top = Math.max(0, Math.floor((y - radius) / TILE));
  const bottom = Math.min(map.rows - 1, Math.floor((y + radius) / TILE));
  const left = Math.max(0, Math.floor((x - radius) / TILE));
  const right = Math.min(map.cols - 1, Math.floor((x + radius) / TILE));
  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      const tile = ty * map.cols + tx;
      if (seen.tiles[tile] === SEEN) continue;
      if (Math.hypot((tx + 0.5) * TILE - x, (ty + 0.5) * TILE - y) > radius) continue;
      seen.tiles[tile] = SEEN;
      anything = true;
    }
  }
  return anything;
}

// Chests open when you walk up to them, and give HP, XP and gold.
export function openChests(run) {
  const { player } = run;
  for (const chest of run.chests) {
    if (chest.open || Math.hypot(chest.x - player.x, chest.y - player.y) > CHEST.reach) continue;
    const healed = Math.min(run.stats.heal, player.maxHp - player.hp);
    player.hp += healed;
    healCompanions(run, run.stats.heal);
    chest.open = true;
    run.seen.changes++;
    run.events.push({ type: 'chest', x: chest.x, y: chest.y, amount: healed });
    scatterGems(run, chest.x, chest.y, Math.round(CHEST.xp * run.floor.strength.xp), CHEST.gems);
    chestGold(run, chest);
  }
}

// True once you've stood on the ladder long enough to go down.
export function holdLadder(run, dt) {
  const { ladder, player } = run;
  if (!ladder) return false;
  const on = Math.hypot(ladder.x - player.x, ladder.y - player.y) < LADDER.reach;
  ladder.held = on ? ladder.held + dt : 0;
  return ladder.held >= LADDER.hold;
}
