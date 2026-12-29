// Hopping down from raised ground, and climbing up it. You can hop down anywhere, and climb up
// anywhere once you have a rope. Whoever is with you comes after you. Monsters do neither: they
// take the stairs.

import { HOP } from '../data/run.js';
import { TILE, isEdge, isHigh, isSolid, lineIsClear } from './map.js';
import { moveBody } from './move.js';

const FARTHEST = 4; // squares of edge that you can get over
const TOUCHING = 1.5; // how close to the edge counts as pushing against it
const MOSTLY = 0.5; // how much of your direction has to go that way

export const isUp = (map, { x, y }) => isHigh(map, Math.floor(x / TILE), Math.floor(y / TILE));

// Where you come out on the other side of an edge in one of the four directions, or null if
// there's no edge there or nothing to stand on beyond it. `up` says which way over it is.
function landing(map, { x, y, feet }, dx, dy, up) {
  const [tx, ty] = [Math.floor(x / TILE), Math.floor(y / TILE)];
  const reach = feet + TOUCHING;
  if (Math.floor((x + dx * reach) / TILE) === tx && Math.floor((y + dy * reach) / TILE) === ty) return null;
  let far = 1;
  while (far <= FARTHEST && isEdge(map, tx + dx * far, ty + dy * far)) far++;
  const [toX, toY] = [tx + dx * far, ty + dy * far];
  if (far === 1 || far > FARTHEST || isSolid(map, toX, toY) || isHigh(map, toX, toY) !== up) return null;
  const past = (to, way) => (way > 0 ? to * TILE + feet + 1 : (to + 1) * TILE - feet - 1);
  return { x: dx ? past(toX, dx) : x, y: dy ? past(toY, dy) : y };
}

// Call it after a step in the direction (dirX, dirY). It has to push against the edge for a
// moment, so nobody falls off by running along it. `climbs` is for someone with a rope.
export function pushEdge(map, body, dirX, dirY, dt, climbs = false) {
  const climb = !isUp(map, body);
  const to = climb && !climbs ? null : landingToward(map, body, dirX, dirY, climb);
  body.push = to ? body.push + dt : 0;
  if (body.push < HOP.push) return;
  body.push = 0;
  if (!climb) body.safe = Math.max(body.safe, HOP.safeAfter);
  const time = Math.hypot(to.x - body.x, to.y - body.y) / (climb ? HOP.climb : HOP.speed);
  body.hop = { fromX: body.x, fromY: body.y, toX: to.x, toY: to.y, age: 0, time, climb };
}

function landingToward(map, body, dirX, dirY, up) {
  const far = Math.hypot(dirX, dirY) || 1;
  const ways = [[Math.sign(dirX), 0, Math.abs(dirX) / far], [0, Math.sign(dirY), Math.abs(dirY) / far]];
  for (const [dx, dy, much] of ways.sort((a, b) => b[2] - a[2])) {
    const to = much > MOSTLY && landing(map, body, dx, dy, up);
    if (to) return to;
  }
  return null;
}

// Nothing can hurt it in the air, but climbing isn't a way to hide.
export function stepHop(map, body, dt) {
  const { hop } = body;
  hop.age += dt;
  const part = Math.min(1, hop.age / hop.time);
  body.x = hop.fromX + (hop.toX - hop.fromX) * part;
  body.y = hop.fromY + (hop.toY - hop.fromY) * part;
  if (hop.climb) body.walked += HOP.climb * dt; // so its feet move
  else body.safe = Math.max(body.safe, HOP.safeAfter);
  if (part < 1) return;
  body.hop = null;
  moveBody(map, body, 0, 0); // out of any wall beside it
}

// How high it is off the ground, for the screen.
export function liftOf({ hop }) {
  return hop && !hop.climb ? Math.sin(Math.min(1, hop.age / hop.time) * Math.PI) * HOP.height : 0;
}

// True if someone with you would get to you quicker over the edge than by the stairs.
export function canFollowOver(map, body, player, climbs) {
  const up = isUp(map, body);
  return (up || climbs) && !player.hop && isUp(map, player) !== up && lineIsClear(map, body.x, body.y, player.x, player.y, isBlocked);
}

const isBlocked = (map, tx, ty) => isSolid(map, tx, ty) && !isEdge(map, tx, ty);
