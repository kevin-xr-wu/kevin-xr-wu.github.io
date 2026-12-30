// Setting up a floor, or a stage of one: which of the marked spots get used this time, and
// everything that is left behind when you go on.

import { LADDER } from '../data/run.js';
import { roomAt } from './map.js';
import { createPaths, updatePaths, walkFrom } from './paths.js';
import { createCrowd, fileCrowd } from './crowd.js';
import { createSeen, knows, lookFrom } from './explore.js';
import { allOpen, setLevers, shutGates, withOwnWalls } from './gates.js';
import { createVents } from './terrain.js';
import { companionsOf } from './companions.js';
import { createBoss } from './boss.js';
import { createDoor } from './doors.js';
import { createForage, foragePlaces } from './forage.js';
import { hasRare, isGuarded, keyOf, placeIn, shareOf } from './stages.js';
import { bringPet, createWild, pickPetSpots } from './pets.js';

// The ladders are in the same places every run. The start, the chests and the wild pets
// aren't, but you never start near a ladder. Walks are measured as if every gate was open.
export function pickSpots(map, floor, rng, moreChests = 0) {
  const ladders = waysOut(map, floor);
  const open = allOpen(map);
  const walks = ladders.map((ladder) => walksFrom(ladder, open));
  const start = pick(map.starts.filter((spot) => walks.every((walk) => walk(spot) >= floor.farApart)), rng);
  const chests = shuffle(map.chests, rng).slice(0, floor.chests + moreChests);
  const riches = shuffle(map.riches, rng).slice(0, floor.riches).map((spot) => ({ ...spot, rich: true }));
  const pets = pickPetSpots(map, floor, rng, [...ladders, ...chests, ...riches], walksFrom(start, open));
  return { start, ladders, chests: [...chests, ...riches], pets };
}

// The ladders to other floors, and the path to the next stage. That one is `path`, and it and
// the ladder behind a guard lead to another `stage` of the same floor.
function waysOut(map, { name, ladders, next, inside }) {
  const down = ladders.map(({ spot, to = name, within, hidden = false }) => ({ ...map.ladders[spot], spot, to, hidden, ...(within && { stage: inside }) }));
  const on = next ? map.ways.map((at, spot) => ({ ...at, spot, to: name, stage: next, path: true, hidden: false })) : [];
  return [...on, ...down];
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

// HP, your bag, kills, whoever is with you and your oxygen stay with the run. The rest starts
// again. `id` is one of the floor's stages, or the first place on it if it's left out.
export function enterFloor(run, name, id) {
  const whole = run.floors.find((one) => one.name === name);
  const floor = placeIn(whole, id);
  const key = keyOf(floor, floor.id);
  const places = foragePlaces(floor, hasRare(whole, floor));
  const map = withOwnWalls(floor.map, places.length > 0);
  const forage = createForage(map, places, floor.strength); // before the pets, who keep clear of it
  const { start, ladders, chests, pets } = pickSpots(map, floor, run.rng, shareOf(floor, run.stats.chests));
  const before = run.known[key];
  const seen = createSeen(map, before?.tiles);
  const first = run.map === null;
  const { player } = run;
  const ways = ladders.map((ladder) => {
    const found = ladder.hidden ? Boolean(before?.found.includes(ladder.spot)) : knows(map, seen, ladder);
    return { ...ladder, held: 0, found };
  });
  const marked = shareOf(floor, run.stats.marked);
  const boss = floor.boss ? createBoss(floor.boss, map.bosses[0], run.rng, floor.strength) : null;
  player.x = player.fromX = start.x;
  player.y = player.fromY = start.y;
  player.slide.x = player.slide.y = 0;
  Object.assign(run, {
    depth: floor.depth,
    floor,
    key,
    map,
    arrivedAt: run.time,
    ladders: boss ? [] : ways,
    shut: boss ? ways : [], // until you beat the boss
    boss,
    chests: chests.map((spot, i) => ({ ...spot, open: false, found: i < marked || (run.stats.keys > 0 && spot.rich === true) })),
    gates: shutGates(map),
    levers: setLevers(map, floor, seen),
    forage,
    // In the abyss it's the rope you came down by, which takes you home.
    doors: floor.doors ? floor.doors.map((to, spot) => createDoor(map.doors[spot], to)) : [createDoor(start, 'home')],
    wild: createWild(floor, pets, run.rng, run.stats),
    seen,
    monsters: boss ? [boss] : [],
    called: [], // by a boss, and here at the end of the step
    projectiles: [],
    shots: [], // from monsters
    blasts: [], // spots that are about to hurt whoever is in them
    puddles: [], // of mud, for a while
    vents: createVents(map, run.rng),
    habitAt: {}, // when the next of each kind can start its attack
    waiting: 0, // spiders around your light
    pickups: [],
    spawnWait: floor.spawns.firstAfter,
    entered: new Set([roomAt(map, start)]), // the rooms you've been in
    pack: 0, // monsters that still have to come because you walked into a room
    paths: createPaths(map),
    pathsWait: 0,
    crowd: createCrowd(map),
  });
  if (!isGuarded(floor) && run.visited.at(-1) !== name) run.visited.push(name);
  bringPet(run);
  run.known[key] = { tiles: seen.tiles, found: [...(before?.found ?? [])] };
  updatePaths(run.paths, map, player.x, player.y);
  fileCrowd(run.crowd, run.monsters);
  lookFrom(run);
  if (first) return;
  for (const one of [player, ...companionsOf(run)]) one.safe = Math.max(one.safe, LADDER.arriveSafe);
}
