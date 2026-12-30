// What lies on the floor, and how it gets to you.

import { PICKUPS } from '../data/pickups.js';
import { gainResource } from './bag.js';
import { TILE, isSolid } from './map.js';

const TURN = 2.4; // the angle from one to the next, which never puts two in the same place

// `count` of one resource, in one pile.
export function drop(run, id, count, x, y) {
  run.pickups.push({ id, count, x, y, fromX: x, fromY: y, speed: 0, thrown: null });
}

// `count` of one resource, one by one around the spot they came from.
export function scatter(run, id, count, x, y) {
  for (let i = 0; i < count; i++) {
    const angle = run.pickups.length * TURN;
    const far = PICKUPS.around + i * PICKUPS.further;
    const [atX, atY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
    const blocked = isSolid(run.map, Math.floor(atX / TILE), Math.floor(atY / TILE));
    drop(run, id, 1, blocked ? x : atX, blocked ? y : atY);
    run.pickups.at(-1).thrown = { x, y, at: run.time };
  }
}

export function stepPickups(run, dt) {
  const { player, pickups, stats } = run;
  for (const one of pickups) {
    one.fromX = one.x;
    one.fromY = one.y;
    if (one.thrown && run.time - one.thrown.at < PICKUPS.air) continue;
    const dx = player.x - one.x;
    const dy = player.y - one.y;
    const distance = Math.hypot(dx, dy);
    // Once it has started towards you it keeps coming.
    if (one.speed === 0 && distance > stats.magnet) continue;
    one.speed = one.speed === 0 ? PICKUPS.pull : one.speed + PICKUPS.hurry * dt;
    const stride = one.speed * dt;
    if (distance <= PICKUPS.reach + stride) {
      one.taken = true;
      gainResource(run, one.id, one.count);
      continue;
    }
    one.x += (dx / distance) * stride;
    one.y += (dy / distance) * stride;
  }
  if (pickups.some(({ taken }) => taken)) run.pickups = pickups.filter(({ taken }) => !taken);
}
