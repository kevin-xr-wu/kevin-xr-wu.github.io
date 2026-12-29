// Setting up a floor: which of the marked spots get used this time, and
// everything that is left behind when you go down.

import { LADDER } from '../data/run.js';
import { createPaths, updatePaths, walkFrom } from './paths.js';
import { createCrowd, fileCrowd } from './crowd.js';
import { createSeen, knows, lookFrom } from './explore.js';
import { allOpen, setLevers, shutGates, withOwnWalls } from './gates.js';
import { createVents } from './terrain.js';
import { bringAllies } from './allies.js';
import { companionsOf } from './companions.js';
import { bringPet, createWild, pickPetSpots } from './pets.js';

// The ladders are in the same places every run. The start, the chests and the wild pets
// aren't, but you never start near a ladder. Walks are measured as if every gate was open.
export function pickSpots(map, floor, rng, moreChests = 0) {
  const ladders = floor.ladders.map(({ spot, to, hidden = false }) => ({ ...map.ladders[spot], spot, to, hidden }));
  const open = allOpen(map);
  const walks = ladders.map((ladder) => walksFrom(ladder, open));
  const start = pick(map.starts.filter((spot) => walks.every((walk) => walk(spot) >= floor.farApart)), rng);
  const chests = shuffle(map.chests, rng).slice(0, floor.chests + moreChests);
  const riches = shuffle(map.riches, rng).slice(0, floor.riches).map((spot) => ({ ...spot, rich: true }));
  const pets = pickPetSpots(map, floor, rng, [...ladders, ...chests, ...riches], walksFrom(start, open));
  return { start, ladders, chests: [...chests, ...riches], pets };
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

// HP, perks, XP, gold, kills, whoever is with you and the clock stay with the run. The rest
// starts again.
export function enterFloor(run, name) {
  const floor = run.floors.find((one) => one.name === name);
  const map = withOwnWalls(floor.map);
  const { start, ladders, chests, pets } = pickSpots(map, floor, run.rng, run.stats.chests);
  const before = run.known[name];
  const seen = createSeen(map, before?.tiles);
  const first = run.map === null;
  const { player } = run;
  player.x = player.fromX = start.x;
  player.y = player.fromY = start.y;
  player.slide.x = player.slide.y = 0;
  Object.assign(run, {
    depth: floor.depth,
    floor,
    map,
    arrivedAt: run.time,
    ladders: ladders.map((ladder) => {
      const found = ladder.hidden ? Boolean(before?.found.includes(ladder.spot)) : knows(map, seen, ladder);
      return { ...ladder, held: 0, found };
    }),
    chests: chests.map((spot, i) => ({ ...spot, open: false, found: i < run.stats.marked || (run.stats.keys > 0 && spot.rich === true) })),
    gates: shutGates(map),
    levers: setLevers(map, floor, seen),
    wild: createWild(floor, pets, run.rng, run.stats),
    seen,
    monsters: [],
    projectiles: [],
    shots: [], // from monsters
    blasts: [], // spots that are about to hurt whoever is in them
    vents: createVents(map, run.rng),
    habitAt: {}, // when the next of each kind can start its attack
    waiting: 0, // spiders around your light
    pickups: [],
    traps: [],
    spawnWait: floor.spawns.firstAfter,
    paths: createPaths(map),
    pathsWait: 0,
    crowd: createCrowd(map),
  });
  run.visited.push(name);
  bringPet(run);
  Object.assign(run.ring, { look: 0, threat: null });
  bringAllies(run);
  run.known[name] = { tiles: seen.tiles, found: [...(before?.found ?? [])] };
  updatePaths(run.paths, map, player.x, player.y);
  fileCrowd(run.crowd, run.monsters);
  lookFrom(run);
  if (first) return;
  for (const one of [player, ...companionsOf(run)]) one.safe = Math.max(one.safe, LADDER.arriveSafe);
}
