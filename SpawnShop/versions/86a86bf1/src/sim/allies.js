// Allies: who comes with you, and how each keeps its place around you. What they share
// with pets is in companions.js.

import { ALLIES, ALLY } from '../data/allies.js';
import { COMPANION } from '../data/companions.js';
import { stepAttack, stepDash, standsStill, useMoves } from './attacks.js';
import { createCompanion, putBeside, rest } from './companions.js';
import { visitNear } from './crowd.js';
import { isSolid, pathIsClear } from './map.js';
import { nextPoint } from './paths.js';
import { canFollowOver, pushEdge, stepHop } from './hop.js';
import { LOOK_EVERY, canWalkTo, chooseFight, distance, turnTo, walkBeside, walkTo } from './walk.js';

const WAYS_OUT = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8); // where else a place can go, if a wall is in the way
const PARTS = [1, 0.5]; // and how much of the way out it is
const BEHIND = 20; // this far from its place, an ally looks where it's going

// Everyone you've unlocked.
export function createAllies({ player, stats }) {
  return Object.keys(ALLIES)
    .filter((kind) => stats[kind] > 0)
    .map((kind) => createCompanion(kind, player.x, player.y, stats));
}

export function bringAllies(run) {
  setPlaces(run);
  for (const ally of run.allies) bringAlly(run, ally);
}

function bringAlly(run, ally) {
  putBeside(run, ally, ally.place.x - run.player.x, ally.place.y - run.player.y);
}

// Where each ally stands when it isn't fighting: always somewhere you could walk straight
// to, and not on top of you or each other.
function setPlaces({ map, player, ring, allies }) {
  const taken = [];
  for (const ally of allies) {
    const at = (angle, part) => ({
      x: player.x + Math.cos(angle) * ALLY.distance * part,
      y: player.y + Math.sin(angle) * ALLY.distance * part,
    });
    const isFree = (place) =>
      taken.every((other) => distance(place, other) >= ALLY.apart) &&
      pathIsClear(map, player.x, player.y, place.x, place.y, Math.min(ally.feet, player.feet) - 1, isSolid);
    const angle = ring.angle + ALLIES[ally.kind].place;
    const best = at(angle, 1);
    ally.place = isFree(best) ? best : freePlace(at, isFree, angle, angleFrom(player, ally)) ?? { x: player.x, y: player.y };
    taken.push(ally.place);
  }
}

// The free one nearest to where it should be. Of two that are about as near, the one on
// the side it's on already.
function freePlace(at, isFree, angle, now) {
  const off = (way) => between(angle, way) + between(now, way) / 4;
  const ways = [...WAYS_OUT].sort((a, b) => off(a) - off(b));
  for (const part of PARTS) {
    for (const way of ways) {
      const place = at(way, part);
      if (isFree(place)) return place;
    }
  }
  return null;
}

const angleFrom = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const between = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function stepAllies(run, view, dt) {
  if (run.allies.length === 0) return;
  turnRing(run, dt);
  setPlaces(run);
  for (const ally of run.allies) stepAlly(run, ally, view, dt);
}

function turnRing(run, dt) {
  const { ring, player } = run;
  if (--ring.look < 0 || ring.threat?.hp <= 0) {
    ring.look = LOOK_EVERY;
    ring.threat = chooseThreat(run);
  }
  const { threat } = ring;
  const [dx, dy] = threat ? [threat.x - player.x, threat.y - player.y] : [player.x - player.fromX, player.y - player.fromY];
  if (dx === 0 && dy === 0) return;
  // The shorter way round.
  const off = Math.atan2(dy, dx) - ring.angle;
  const left = Math.atan2(Math.sin(off), Math.cos(off));
  ring.angle += Math.sign(left) * Math.min(Math.abs(left), ALLY.turn * dt);
}

// The nearest monster, but the same one as before unless another is clearly nearer.
// Otherwise the places would swing back and forth between two.
function chooseThreat({ player, crowd, monsters, ring }) {
  let best = null;
  let nearest = ALLY.notice;
  if (ring.threat?.hp > 0 && monsters.includes(ring.threat)) {
    const far = distance(ring.threat, player);
    if (far < ALLY.notice) [best, nearest] = [ring.threat, far - ALLY.swap];
  }
  visitNear(crowd, player.x, player.y, ALLY.notice, (monster) => {
    const far = distance(monster, player);
    if (monster.hp <= 0 || far >= nearest) return;
    nearest = far;
    best = monster;
  });
  return best;
}

function stepAlly(run, ally, view, dt) {
  rest(run, ally, dt);
  if (ally.dash) return stepDash(run, ally, dt);
  if (ally.hop) return stepHop(run.map, ally, dt);

  if (distance(ally, run.player) > Math.max(view.width, view.height)) bringAlly(run, ally);
  if (--ally.look < 0 || ally.target?.hp <= 0) {
    ally.look = LOOK_EVERY;
    ally.target = ALLIES[ally.kind].aloof ? null : chooseFight(run, ally, ALLY.stray);
    ally.sees = canWalkTo(run.map, ally, run.player);
  }
  stepAttack(run, ally, dt);
  if (!standsStill(ally)) walk(run, ally, dt);
  useMoves(run, ally);
}

// It gives ground only this far, so that monsters don't push it past you.
function isInFront({ player, ring }, { x, y }) {
  const ahead = (x - player.x) * Math.cos(ring.angle) + (y - player.y) * Math.sin(ring.angle);
  return ahead > ALLY.hold;
}

function walk(run, ally, dt) {
  const { map, paths, player, stats } = run;
  if (ally.target) {
    walkBeside(map, ally, ally.target, dt, isInFront(run, ally) ? COMPANION.backOff : 0);
    const short = ALLY.room - distance(ally, player);
    if (short > 0) walkTo(map, ally, player, -Math.min(ally.now.speed * dt, short)); // away from you
    return;
  }
  const { place } = ally;
  const gap = distance(ally, place);
  // Standing still, it doesn't shuffle along with every small turn of the places.
  if (gap > ALLY.settle || player.moving) ally.settled = false;
  if (gap < 1) ally.settled = true;
  if (player.moving && gap < BEHIND) turnTo(ally, ally.x + player.facing * BEHIND);
  else if (!ally.settled) turnTo(ally, place.x);
  if (ally.settled) return;
  // Straight to its place, else towards you, around walls if it has to.
  const over = canFollowOver(map, ally, player, stats.climb > 0);
  const point = over ? player : canWalkTo(map, ally, place) ? place : (!ally.sees && nextPoint(paths, map, ally.x, ally.y)) || player;
  const speed = Math.max(ally.now.speed, stats.speed * COMPANION.hurry);
  walkTo(map, ally, point, Math.min(speed * dt, gap));
  if (over) pushEdge(map, ally, player.x - ally.x, player.y - ally.y, dt, stats.climb > 0);
}
