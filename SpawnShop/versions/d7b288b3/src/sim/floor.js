// Setting up a floor: which of the marked spots get used this time, and
// everything that is left behind when you go down.

import { LADDER } from '../data/run.js';
import { createPaths, updatePaths, walkFrom } from './paths.js';
import { createCrowd, fileCrowd } from './crowd.js';
import { createSeen, lookFrom } from './explore.js';

// Picks a start, a ladder far enough from it, and the chests.
export function pickSpots(map, floor, rng, moreChests = 0) {
  const start = pick(map.starts, rng);
  const paths = createPaths(map);
  updatePaths(paths, map, start.x, start.y);
  const walk = (spot) => walkFrom(paths, map, spot.x, spot.y);
  const far = map.ladders.filter((spot) => walk(spot) >= floor.farApart);
  return {
    start,
    ladder: map.ladders.length === 0 ? null : pick(far, rng),
    chests: shuffle(map.chests, rng).slice(0, floor.chests + moreChests),
  };
}

function pick(list, rng) {
  if (list.length === 0) throw new Error('No spot to pick from');
  return list[Math.floor(rng() * list.length)];
}

function shuffle(list, rng) {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// A circle that has the ladder in it, but not in the middle. Null without the node
// that shows it.
function circleAround({ stats, rng }, map, ladder) {
  const share = LADDER.hints[Math.min(stats.hint, LADDER.hints.length) - 1];
  if (!share) return null;
  const radius = map.width * share;
  const angle = rng() * Math.PI * 2;
  const off = rng() * radius * 0.7;
  return { x: ladder.x + Math.cos(angle) * off, y: ladder.y + Math.sin(angle) * off, radius };
}

// HP, weapons, XP, gold, kills and the clock stay with the run. The rest starts
// again.
export function enterFloor(run, depth) {
  const floor = run.floors[depth];
  const { map } = floor;
  const { start, ladder, chests } = pickSpots(map, floor, run.rng, run.stats.chests);
  const { player } = run;
  player.x = player.fromX = start.x;
  player.y = player.fromY = start.y;
  Object.assign(run, {
    depth,
    floor,
    map,
    arrivedAt: run.time,
    ladder: ladder && { ...ladder, held: 0, found: false },
    hint: ladder && circleAround(run, map, ladder),
    chests: chests.map((spot) => ({ ...spot, open: false, found: false })),
    seen: createSeen(map, run.known[floor.name]),
    monsters: [],
    projectiles: [],
    pickups: [],
    spawnWait: floor.spawns.firstAfter,
    paths: createPaths(map),
    pathsWait: 0,
    crowd: createCrowd(map),
  });
  run.known[floor.name] = run.seen.tiles;
  updatePaths(run.paths, map, player.x, player.y);
  fileCrowd(run.crowd, run.monsters);
  lookFrom(run);
  if (depth > 0) player.safe = Math.max(player.safe, LADDER.arriveSafe);
}
