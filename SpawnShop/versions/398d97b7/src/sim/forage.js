// Things to gather: where they stand, and how they break. They're in the same spots on every trip.
// Your weapon hits them by itself. When the HP of one is gone it leaves its resource, and it's back
// the next time you come to the floor.

import { FORAGE, SPREAD } from '../data/forage.js';
import { resourcesOf } from '../data/resources.js';
import { createRng } from '../rng.js';
import { TILE, groundUnder, isSolid, isTall, lineIsClear, tileCentre, tileIndex } from './map.js';
import { FLASH_TIME } from './monsters.js';
import { createPaths, updatePaths, walkFrom } from './paths.js';
import { scatter } from './pickups.js';

const GROWS_ON = ['open', 'flowers', 'high', 'mud', 'ice']; // never on a road, or on what shows the way
const CLOSER = 0.8; // how much closer together they get, each time a room is too small for them

const kindOf = ({ kind, material }) => (kind === 'rare' ? 'rare' : material);

// The spots on a place, as { x, y, id, kind }, with the resource's id and a kind from data/forage.js.
// `rare` says if this is where the floor's rare one is. They only depend on the map.
const placed = new WeakMap();
export function foragePlaces(place, rare) {
  const { map, name, boss } = place;
  const resources = resourcesOf(name);
  if (resources.length === 0 || boss) return [];
  if (!placed.has(map)) placed.set(map, pickPlaces(map, resources, rare));
  return placed.get(map);
}

function pickPlaces(map, resources, rare) {
  const rng = createRng(parseInt(map.id, 36));
  const idOf = Object.fromEntries(resources.map((one) => [kindOf(one), one.id]));
  const open = openSquares(map);
  const spots = rare ? pickRare(map, open).map((at) => ({ ...at, kind: 'rare', id: idOf.rare })) : [];
  for (const room of byRoom(map, open)) {
    const count = Math.max(SPREAD.fewest, Math.round(room.size / SPREAD.each));
    let left = count;
    let mine = [];
    for (let apart = SPREAD.apart; left > 0 && apart >= SPREAD.least; apart *= CLOSER) {
      for (const spot of shuffle(room.squares, rng)) {
        if (left === 0) break;
        if ([...spots, ...mine].some((other) => near(other, spot, apart))) continue;
        mine.push(spot);
        left--;
      }
    }
    // Half of each, whatever the size of the room.
    const first = rng() < 0.5 ? 0 : 1;
    mine = mine.map((at, i) => ({ ...at, kind: (i + first) % 2 ? 'soft' : 'hard' }));
    spots.push(...mine.map((at) => ({ ...at, id: idOf[at.kind] })));
  }
  return spots;
}

const near = (a, b, squares) => Math.abs(a.x - b.x) < squares * TILE && Math.hypot(a.x - b.x, a.y - b.y) < squares * TILE;

// Every square where one can stand: nothing in the way on any side, so one that blocks never
// closes a way, and not too close to anything else that's marked on the map.
function openSquares(map) {
  const marks = Object.entries(SPREAD.from).flatMap(([what, squares]) => map[what].map(({ x, y }) => ({ x, y, squares })));
  const open = [];
  for (let ty = 0; ty < map.rows; ty++) {
    for (let tx = 0; tx < map.cols; tx++) {
      const spot = tileCentre(tx, ty);
      if (map.room[ty * map.cols + tx] < 0 || !GROWS_ON.includes(groundUnder(map, spot))) continue;
      if (!isOpen(map, tx, ty) || marks.some((mark) => near(mark, spot, mark.squares))) continue;
      open.push(spot);
    }
  }
  return open;
}

function isOpen(map, tx, ty) {
  for (let y = ty - 1; y <= ty + 1; y++) {
    for (let x = tx - 1; x <= tx + 1; x++) if (isSolid(map, x, y) || map.ground[y * map.cols + x] === 'stairs') return false;
  }
  return true;
}

// The open squares of each room, and how large the whole room is.
function byRoom(map, open) {
  const rooms = Array.from({ length: map.rooms }, () => ({ size: 0, squares: [] }));
  for (const room of map.room) if (room >= 0) rooms[room].size++;
  for (const spot of open) rooms[map.room[tileIndex(map, spot.x, spot.y)]].squares.push(spot);
  return rooms.filter(({ size }) => size >= SPREAD.room);
}

// Where the map says (F). Otherwise as far as it gets from every way in and out.
function pickRare(map, open) {
  if (map.rares.length > 0) return map.rares;
  const doors = [...map.starts, ...map.ladders, ...map.ways];
  const unlocked = { ...map, solid: map.solid.slice() };
  for (const { tiles } of map.gates) for (const tile of tiles) unlocked.solid[tile] = 0;
  const paths = createPaths(map);
  const walks = open.map(() => Infinity);
  for (const door of doors) {
    updatePaths(paths, unlocked, door.x, door.y);
    open.forEach(({ x, y }, i) => (walks[i] = Math.min(walks[i], reachable(walkFrom(paths, map, x, y)))));
  }
  const best = walks.indexOf(Math.max(...walks.filter(Number.isFinite)));
  return best < 0 ? [] : [open[best]];
}

const reachable = (walk) => (walk === Infinity ? -1 : walk);

function shuffle(list, rng) {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// All of them whole again. The ones that block stand on squares of `map` that are solid until
// they break, so it has to be the run's own copy.
export function createForage(map, places, strength) {
  return places.map(({ x, y, id, kind }) => {
    const { hp: base, radius, weight, blocks } = FORAGE[kind];
    const hp = Math.round(base * strength.hp);
    if (blocks) map.solid[tileIndex(map, x, y)] = 1;
    return { id, kind, x, y, radius, weight, hp, fullHp: hp, flash: 0, found: false };
  });
}

export const isStanding = ({ hp }) => hp > 0;

// The closest one whose edge is within `range` of `from`, with nothing in between that stops a knife.
export function nearestForage({ map, forage }, from, range) {
  let best = null;
  let nearest = range;
  for (const node of forage) {
    if (node.hp <= 0) continue;
    const far = Math.hypot(node.x - from.x, node.y - from.y) - node.radius;
    if (far >= nearest || !lineIsClear(map, from.x, from.y, node.x, node.y, isTall)) continue;
    nearest = far;
    best = node;
  }
  return best;
}

// Calls visit(node) for every one that still stands and whose body is within `reach` of a point.
// Stops early if visit returns true.
export function visitForage({ forage }, x, y, reach, visit) {
  for (const node of forage) {
    if (node.hp <= 0) continue;
    const far = reach + node.radius;
    if (Math.abs(node.x - x) > far || Math.hypot(node.x - x, node.y - y) > far) continue;
    if (visit(node)) return;
  }
}

// A hit from something moving along (dirX, dirY). `look` says what it was, for the screen.
export function hurtForage(run, node, damage, dirX, dirY, look = 'knife') {
  if (node.hp <= 0) return;
  const amount = Math.max(1, Math.round(damage * (run.stats.gather ?? 1)));
  const { x, y, id, kind } = node;
  node.hp = Math.max(0, node.hp - amount);
  node.flash = FLASH_TIME;
  run.events.push({ type: 'chip', x, y, amount, look, dirX, dirY, body: node });
  if (node.hp > 0) return;
  const { gives, blocks } = FORAGE[kind];
  if (blocks) {
    run.map.solid[tileIndex(run.map, x, y)] = 0;
    run.pathsWait = 0; // there's a shorter way now
  }
  if (kind === 'rare') run.seen.changes++;
  run.events.push({ type: 'broken', x, y, body: node });
  scatter(run, id, gives, x, y);
}

export function stepForage({ forage }, dt) {
  for (const node of forage) if (node.flash > 0) node.flash = Math.max(0, node.flash - dt);
}
