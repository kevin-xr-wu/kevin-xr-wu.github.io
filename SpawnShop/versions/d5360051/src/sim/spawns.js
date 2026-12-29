import { PACK } from '../data/run.js';
import { TILE, tileCentre, isSolid, roomAt } from './map.js';
import { canReach } from './paths.js';
import { createMonster } from './monsters.js';

// How far past each edge of the screen a monster's feet must be before none of
// it shows. Monsters are drawn upwards from their feet, so the bottom needs most.
const HIDDEN = { side: 22, top: 6, bottom: 64 };
const TRIES = 30;

export function isHidden(view, x, y) {
  return (
    x < view.x - HIDDEN.side ||
    x > view.x + view.width + HIDDEN.side ||
    y < view.y - HIDDEN.top ||
    y > view.y + view.height + HIDDEN.bottom
  );
}

// A spot just off screen, on open ground that isn't a path between two rooms, with a way to the
// player. Null if a few tries find none, which can happen in a corner of the map.
export function findSpawnPoint(run, view, rng) {
  const left = view.x - HIDDEN.side - TILE;
  const top = view.y - HIDDEN.top - TILE;
  const width = view.width + 2 * (HIDDEN.side + TILE);
  const height = view.height + HIDDEN.top + HIDDEN.bottom + 2 * TILE;
  for (let i = 0; i < TRIES; i++) {
    // A random point along the four sides of that rectangle.
    let along = rng() * 2 * (width + height);
    let x = left;
    let y = top;
    if (along < 2 * width) {
      x += along % width;
      if (along >= width) y += height;
    } else {
      along -= 2 * width;
      y += along % height;
      if (along >= height) x += width;
    }
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (isSolid(run.map, tx, ty) || run.map.calm[ty * run.map.cols + tx]) continue;
    const spot = tileCentre(tx, ty);
    if (isHidden(view, spot.x, spot.y) && canReach(run.paths, run.map, spot.x, spot.y)) return spot;
  }
  return null;
}

// How many arrive a second, `time` seconds into the run.
export function spawnRate({ perSecond }, time) {
  const minute = Math.min(time / 60, perSecond.length - 1);
  const before = Math.floor(minute);
  const after = Math.min(before + 1, perSecond.length - 1);
  return perSecond[before] + (perSecond[after] - perSecond[before]) * (minute - before);
}

// Picks a kind by share, from the ones that show up this early.
export function pickKind({ kinds }, time, rng) {
  const around = kinds.filter(({ from = 0 }) => time >= from);
  let at = rng() * around.reduce((sum, { share }) => sum + share, 0);
  return (around.find(({ share }) => (at -= share) < 0) ?? around.at(-1)).kind;
}

// The first time you walk into a room, a few of them come at once.
function enterRoom(run) {
  const { map, player, floor, entered } = run;
  const room = roomAt(map, player);
  if (room < 0 || entered.has(room)) return;
  entered.add(room);
  run.pack = floor.pack ?? 0;
}

export function stepSpawns(run, view, rng, dt) {
  const { spawns, strength } = run.floor;
  run.spawnWait -= dt;
  enterRoom(run);
  if (run.pack > 0) run.spawnWait = Math.min(run.spawnWait, PACK.apart);
  if (run.spawnWait > 0 || run.monsters.length >= spawns.most) return;
  const spot = findSpawnPoint(run, view, rng);
  if (!spot) return;

  const { elites } = spawns;
  const often = run.stats.elites;
  run.eliteAt ??= elites ? elites.first / often : Infinity;
  const elite = run.time >= run.eliteAt;
  if (elite) run.eliteAt = run.time + elites.every / often;
  run.monsters.push(createMonster(pickKind(spawns, run.time, rng), spot.x, spot.y, rng, { elite, strength }));
  run.pack = Math.max(0, run.pack - 1);
  run.spawnWait = 1 / spawnRate(spawns, run.time);
}
