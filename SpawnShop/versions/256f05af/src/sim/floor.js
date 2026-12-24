// Setting up a floor: which of the marked spots get used this time, and
// everything that is left behind when you go down.

import { LADDER } from '../data/run.js';
import { createPaths, updatePaths, walkFrom } from './paths.js';
import { createCrowd, fileCrowd } from './crowd.js';
import { createSeen, knows, lookFrom } from './explore.js';

// The ladder is in the same place every run. The start and the chests aren't, but
// you never start near the ladder.
export function pickSpots(map, floor, rng, moreChests = 0) {
  const ladder = map.ladders[floor.ladder] ?? null;
  return {
    ladder,
    start: pick(ladder ? startsFarFrom(ladder, map, floor.farApart) : map.starts, rng),
    chests: shuffle(map.chests, rng).slice(0, floor.chests + moreChests),
  };
}

function startsFarFrom(ladder, map, farApart) {
  const paths = createPaths(map);
  updatePaths(paths, map, ladder.x, ladder.y);
  return map.starts.filter(({ x, y }) => walkFrom(paths, map, x, y) >= farApart);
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

// HP, weapons, XP, gold, kills and the clock stay with the run. The rest starts
// again.
export function enterFloor(run, depth) {
  const floor = run.floors[depth];
  const { map } = floor;
  const { start, ladder, chests } = pickSpots(map, floor, run.rng, run.stats.chests);
  const seen = createSeen(map, run.known[floor.name]);
  const { player } = run;
  player.x = player.fromX = start.x;
  player.y = player.fromY = start.y;
  Object.assign(run, {
    depth,
    floor,
    map,
    arrivedAt: run.time,
    ladder: ladder && { ...ladder, held: 0, found: knows(map, seen, ladder) },
    chests: chests.map((spot, i) => ({ ...spot, open: false, found: i < run.stats.marked })),
    seen,
    monsters: [],
    projectiles: [],
    pickups: [],
    spawnWait: floor.spawns.firstAfter,
    paths: createPaths(map),
    pathsWait: 0,
    crowd: createCrowd(map),
  });
  run.known[floor.name] = seen.tiles;
  updatePaths(run.paths, map, player.x, player.y);
  fileCrowd(run.crowd, run.monsters);
  lookFrom(run);
  if (depth > 0) player.safe = Math.max(player.safe, LADDER.arriveSafe);
}
