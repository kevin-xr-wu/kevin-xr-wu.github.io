// How whoever is with you gets to where it wants to be. In a fight it stops where its
// attacks reach a monster but the monster can't touch it.

import { COMPANION } from '../data/companions.js';
import { moveBody } from './move.js';
import { isSolid, pathIsClear } from './map.js';
import { visitNear } from './crowd.js';

export const LOOK_EVERY = 8; // steps between looks around
const APART = 4; // the gap it leaves when it can't stand beside a monster
const UNSETTLE = 4; // how far off it has to be before it moves to a better place

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const canWalkTo = (map, body, { x, y }) => pathIsClear(map, body.x, body.y, x, y, body.feet - 1, isSolid);

export function walkTo(map, body, point, stride) {
  const far = distance(body, point) || 1;
  moveBody(map, body, ((point.x - body.x) / far) * stride, ((point.y - body.y) / far) * stride);
}

// It never turns round in the middle of an attack.
export function turnTo(body, x) {
  if (!body.attack && Math.abs(x - body.x) > 2) body.facing = Math.sign(x - body.x);
}

// The monster nearest to it, of the ones within `stray` of you that it can walk
// straight to.
export function chooseFight({ map, player, crowd }, body, stray) {
  let best = null;
  let nearest = Infinity;
  visitNear(crowd, player.x, player.y, stray, (monster) => {
    if (monster.hp <= 0 || distance(monster, player) > stray) return;
    const far = distance(monster, body);
    // Narrower than its body, because it slides past a corner that's a little in the way.
    if (far >= nearest || !pathIsClear(map, body.x, body.y, monster.x, monster.y, body.feet / 2, isSolid)) return;
    nearest = far;
    best = monster;
  });
  if (best) body.side = chooseSide(map, body, best);
  return best;
}

// Close attacks go straight left or right, so it stands level with the monster, as far
// off as it can still hit it. When the monster comes closer it steps back.
const spotBeside = (body, target, side) => ({ x: target.x + side * (body.now.stand + target.radius), y: target.y });

// The side it's on already, unless there's a wall in the way.
function chooseSide(map, body, target) {
  const nearer = Math.sign(body.x - target.x) || -body.facing;
  return [nearer, -nearer].find((side) => canWalkTo(map, body, spotBeside(body, target, side))) ?? 0;
}

// `backOff` is how fast it steps back, as a part of its speed.
export function walkBeside(map, body, target, dt, backOff = COMPANION.backOff) {
  const apart = body.now.stand + target.radius;
  const spot = spotBeside(body, target, body.side);
  // With no side free it goes up to the monster, but not so close that they touch.
  const off = body.side === 0 ? Math.max(0, distance(body, target) - body.radius - target.radius - APART) : distance(body, spot);
  turnTo(body, target.x);
  if (off < 0.5) body.settled = true;
  if (off > UNSETTLE) body.settled = false;
  if (body.settled) return;
  const speed = body.now.speed * (distance(body, target) < apart ? backOff : 1);
  walkTo(map, body, spot, Math.min(speed * dt, off));
}
