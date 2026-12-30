// What the ground under you does: mud holds you back, on ice you slide, and vents go off.

import { ICE, MUD, VENT } from '../data/terrain.js';
import { inPuddle, markBlast } from './blasts.js';
import { groundUnder } from './map.js';

const SLICK = ['ice', 'river'];

// Mud and ice do nothing to you with the right boots on.
const holds = ({ map, player, stats }, ...kinds) => stats.footing === 0 && kinds.includes(groundUnder(map, player));
const isInMud = (run) => holds(run, 'mud') || (run.stats.footing === 0 && inPuddle(run, run.player));

export const isSliding = (run) => holds(run, ...SLICK);

// How fast you walk on what's under you, next to your own speed.
export function paceHere(run) {
  if (isInMud(run)) return MUD.pace;
  return isSliding(run) ? ICE.pace : 1;
}

// Where this step takes you. On ice you mostly keep going the way you went.
export function strideOn(run, direction, speed, dt) {
  const { slide } = run.player;
  const [toX, toY] = [direction.x * speed, direction.y * speed];
  const part = isSliding(run) ? Math.min(1, ICE.grip * dt) : 1;
  slide.x += (toX - slide.x) * part;
  slide.y += (toY - slide.y) * part;
  return { x: slide.x * dt, y: slide.y * dt };
}

// A wall takes the speed that went into it.
export function endSlide({ player }, dt) {
  player.slide.x = (player.x - player.fromX) / dt;
  player.slide.y = (player.y - player.fromY) / dt;
}

export const createVents = ({ vents }, rng) =>
  vents.map(({ x, y }) => {
    const [least, most] = VENT.every;
    const every = least + rng() * (most - least);
    return { x, y, every, from: rng() * every };
  });

export function stepVents(run, dt) {
  const { player, floor: { strength } } = run;
  for (const { x, y, every, from } of run.vents) {
    const turn = (time) => Math.floor((time + from) / every);
    if (turn(run.time) === turn(run.time - dt)) continue;
    if (Math.hypot(x - player.x, y - player.y) > VENT.near) continue;
    const { warn: wait, area, damage, burn } = VENT;
    markBlast(run, { x, y, wait, area, damage: Math.round(damage * strength.damage), burn: Math.round(burn * strength.hp), look: 'vent' });
  }
}
