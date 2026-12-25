// Setting up a floor: which of the marked spots get used this time, and
// everything that is left behind when you go down.

import { LADDER } from '../data/run.js';
import { createPaths, updatePaths, walkFrom } from './paths.js';
import { createCrowd, fileCrowd } from './crowd.js';
import { createSeen, knows, lookFrom } from './explore.js';
import { bringAllies } from './allies.js';
import { companionsOf } from './companions.js';
import { bringPet, createWild, pickPetSpots } from './pets.js';

// The ladder is in the same place every run. The start, the chests and the wild pets
// aren't, but you never start near the ladder.
export function pickSpots(map, floor, rng, moreChests = 0) {
  const ladder = map.ladders[floor.ladder] ?? null;
  const toLadder = ladder ? walksFrom(ladder, map) : () => Infinity;
  const start = pick(map.starts.filter((spot) => toLadder(spot) >= floor.farApart), rng);
  const chests = shuffle(map.chests, rng).slice(0, floor.chests + moreChests);
  const pets = pickPetSpots(map, floor, rng, ladder ? [ladder, ...chests] : chests, walksFrom(start, map));
  return { start, ladder, chests, pets };
}

// Tells how long the walk is from here to any other spot, in squares.
function walksFrom({ x, y }, map) {
  const paths = createPaths(map);
  updatePaths(paths, map, x, y);
  return (spot) => walkFrom(paths, map, spot.x, spot.y);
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

// HP, weapons, XP, gold, kills, whoever is with you and the clock stay with the run. The rest
// starts again.
export function enterFloor(run, depth) {
  const floor = run.floors[depth];
  const { map } = floor;
  const { start, ladder, chests, pets } = pickSpots(map, floor, run.rng, run.stats.chests);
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
    wild: createWild(floor, pets, run.rng, run.stats),
    seen,
    monsters: [],
    projectiles: [],
    pickups: [],
    spawnWait: floor.spawns.firstAfter,
    paths: createPaths(map),
    pathsWait: 0,
    crowd: createCrowd(map),
  });
  bringPet(run);
  Object.assign(run.ring, { look: 0, threat: null });
  bringAllies(run);
  run.known[floor.name] = seen.tiles;
  updatePaths(run.paths, map, player.x, player.y);
  fileCrowd(run.crowd, run.monsters);
  lookFrom(run);
  if (depth === 0) return;
  for (const one of [player, ...companionsOf(run)]) one.safe = Math.max(one.safe, LADDER.arriveSafe);
}
