// Finding your way: what you've seen of the floor, the chests and the ladders.

import { CHEST, LADDER, PIECE, WAY } from '../data/run.js';
import { PICKUPS } from '../data/levels.js';
import { TILE, tileIndex } from './map.js';
import { chestGold } from './gold.js';
import { scatterGems } from './pickups.js';
import { healCompanions } from './companions.js';
import { applyPerks } from './perks.js';
import { throwAround } from './weapons.js';

export const AROUND_MARK = 48; // so nothing is ever marked in the middle of nowhere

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

// How far around you the minimap fills in. In the dark, that's as far as your light reaches.
export const sightOf = ({ stats, floor }) => stats.sight * (floor.light ?? 1);

// Light on the ground is wider than it is high.
export const FLATTER = 0.86;

// How far a spot is from (x, y), as a part of how far your light reaches.
export const partOfLight = (run, spot, { x, y }) => Math.hypot(spot.x - x, (spot.y - y) / FLATTER) / sightOf(run);

// True if you've seen this spot, in this run or an earlier one.
export function knows(map, seen, { x, y }) {
  return seen.tiles[tileIndex(map, x, y)] > 0;
}

export function lookAround(run, view) {
  const { map, player, seen } = run;
  const sight = sightOf(run);
  for (const mark of [...run.ladders, ...run.chests, ...run.levers, ...run.wild]) {
    if (mark.found) continue;
    // A ladder gives light of its own, so you see it from as far away in the dark as anywhere.
    const lit = !run.floor.light || run.ladders.includes(mark);
    if (!inSight(player, lit ? view : null, mark, mark.hidden ? secretSight(run) : sight)) continue;
    mark.found = true;
    if (mark.hidden) keepSecret(run, mark);
    reveal(map, seen, mark.x, mark.y, AROUND_MARK);
    seen.changes++;
  }
  const squares = lookFrom(run);
  if (squares > 0) uncover(run, squares);
}

// Beyond your screen, a hidden ladder takes more finding than anything else.
const secretSight = ({ stats }) => LADDER.close * stats.secrets;

// Seeing the ground around a hidden ladder doesn't give it away, so what you've found is
// remembered by itself.
function keepSecret(run, { x, y, spot }) {
  run.known[run.key].found.push(spot);
  run.events.push({ type: 'secret', x, y });
}

// Fills in the minimap around the player, and says how many squares were new.
export function lookFrom(run) {
  const { map, seen, player: { x, y } } = run;
  const at = tileIndex(map, x, y);
  if (at === seen.at) return 0;
  seen.at = at;
  const squares = reveal(map, seen, x, y, sightOf(run));
  if (squares > 0) seen.changes++;
  return squares;
}

// What filling in the map does for you.
function uncover(run, squares) {
  const { player, stats } = run;
  const pieces = Math.floor((run.uncovered + squares) / PIECE) - Math.floor(run.uncovered / PIECE);
  run.uncovered += squares;
  run.freshAt = run.time;
  if (pieces === 0 || stats.find === 0) return;
  heal(run, player, pieces * stats.find);
  if (stats.findAll) healCompanions(run, pieces * stats.find);
}

function heal(run, player, amount) {
  const healed = Math.min(amount, player.maxHp - player.hp);
  player.hp += healed;
  if (healed > 0) run.events.push({ type: 'heal', x: player.x, y: player.y, amount: healed });
}

// The nearest of these that you haven't had yet, for the arrows that point to it.
export function nearest({ x, y }, spots) {
  let best = null;
  for (const spot of spots) {
    if (spot.open) continue;
    const far = Math.hypot(spot.x - x, spot.y - y);
    if (!best || far < best.far) best = { spot, far };
  }
  return best?.spot ?? null;
}

// Anything on your screen counts as seen, however wide the screen is. In the dark there's no `view`.
function inSight(player, view, { x, y }, sight) {
  const onScreen = view && x > view.x && x < view.x + view.width && y > view.y && y < view.y + view.height;
  return onScreen || Math.hypot(x - player.x, y - player.y) < sight;
}

export function reveal(map, seen, x, y, radius) {
  let squares = 0;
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
      squares++;
    }
  }
  return squares;
}

// Chests open when you walk up to them, and give HP, XP and gold. Rich ones give more.
export function openChests(run) {
  const { player } = run;
  for (const chest of run.chests) {
    if (chest.open || Math.hypot(chest.x - player.x, chest.y - player.y) > CHEST.reach) continue;
    run.opened++;
    if (run.stats.feast > 0) applyPerks(run);
    const heal = chest.rich ? Infinity : run.stats.heal;
    const healed = Math.min(heal, player.maxHp - player.hp);
    player.hp += healed;
    healCompanions(run, heal);
    chest.open = true;
    run.seen.changes++;
    run.events.push({ type: 'chest', x: chest.x, y: chest.y, amount: healed });
    scatterGems(run, chest.x, chest.y, Math.round(CHEST.xp * run.floor.strength.xp * (chest.rich ? CHEST.rich : 1)), CHEST.gems);
    chestGold(run, chest);
    if (run.stats.trap > 0) run.traps.push({ x: chest.x, y: chest.y, rounds: run.stats.trap, wait: 0 });
    if (run.stats.rush > 0) run.knife.rushUntil = run.time + run.stats.rush;
    if (run.stats.pullAll) for (const one of run.pickups) one.speed ||= PICKUPS.pull;
  }
}

// Chests that are still throwing knives.
export function stepTraps(run, dt) {
  for (const trap of run.traps) {
    trap.wait -= dt;
    if (trap.wait > 0) continue;
    trap.wait += CHEST.trap.every;
    trap.rounds--;
    throwAround(run, run.knife.now, trap, CHEST.trap.knives, 'knife', trap.rounds * 0.2);
  }
  run.traps = run.traps.filter(({ rounds }) => rounds > 0);
}

// The ladder that you've stood on long enough to go down, or the path you've walked into, if
// there is one.
export function holdLadder({ ladders, player }, dt) {
  const rules = ({ path }) => (path ? WAY : LADDER);
  for (const ladder of ladders) {
    const on = Math.hypot(ladder.x - player.x, ladder.y - player.y) < rules(ladder).reach;
    ladder.held = on ? ladder.held + dt : 0;
  }
  return ladders.find((ladder) => ladder.held >= rules(ladder).hold) ?? null;
}
