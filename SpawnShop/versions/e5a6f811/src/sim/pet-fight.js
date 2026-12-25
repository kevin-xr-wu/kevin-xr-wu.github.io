// How your pet walks and fights. It goes for monsters that come close to you, and
// otherwise stays by your side.

import { PET, PETS } from '../data/pets.js';
import { WIDEST } from '../data/monsters.js';
import { moveBody } from './move.js';
import { isSolid, pathIsClear } from './map.js';
import { nextPoint } from './paths.js';
import { visitNear } from './crowd.js';
import { hurtMonster } from './monsters.js';
import { chooseTarget, hurtAround, throwAt } from './weapons.js';
import { bringPet } from './pets.js';

const LOOK_EVERY = 8; // steps between looks around
const OVERRUN = 14; // how far past its target a dash goes

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function stepPet(run, view, dt) {
  const { pet, player } = run;
  if (!pet) return;
  pet.fromX = pet.x;
  pet.fromY = pet.y;
  pet.safe = Math.max(0, pet.safe - dt);
  if (run.time - pet.hitAt > PET.restAfter) {
    pet.hp = Math.min(pet.maxHp, pet.hp + pet.maxHp * PET.rest * run.stats.petRest * dt);
  }
  for (const move of pet.moves) move.wait = Math.max(0, move.wait - dt);
  if (pet.dash) return stepDash(run, dt);

  if (distance(pet, player) > Math.max(view.width, view.height)) bringPet(run);
  if (--pet.look < 0 || pet.target?.hp <= 0) {
    pet.look = LOOK_EVERY;
    pet.target = PETS[pet.kind].aloof ? null : chooseFight(run);
    const goal = pet.target ?? player;
    pet.sees = pathIsClear(run.map, pet.x, pet.y, goal.x, goal.y, pet.feet - 1, isSolid);
  }
  walk(run, dt);
  for (const move of pet.moves) {
    if (move.wait > 0) continue;
    const about = PETS[pet.kind].moves[move.id];
    if (WAYS[about.way](run, pet, move.now, about)) move.wait = move.now.cooldown;
    if (pet.dash) return;
  }
}

// The monster nearest to the pet, of the ones near you that it can walk straight to.
function chooseFight({ map, player, pet, crowd }) {
  let best = null;
  let nearest = Infinity;
  visitNear(crowd, player.x, player.y, PET.stray, (monster) => {
    if (monster.hp <= 0 || distance(monster, player) > PET.stray) return;
    const far = distance(monster, pet);
    if (far >= nearest || !pathIsClear(map, pet.x, pet.y, monster.x, monster.y, pet.feet - 1, isSolid)) return;
    nearest = far;
    best = monster;
  });
  return best;
}

function walk({ map, paths, player, pet, stats }, dt) {
  const { target } = pet;
  const goal = target ?? player;
  // Right up to a monster, but a few steps behind you.
  const gap = distance(pet, goal) - (target ? pet.radius + target.radius : PET.near);
  if (!target && distance(pet, player) < PET.near / 2) {
    // Out from under your feet, to whichever side it's on.
    moveBody(map, pet, (Math.sign(pet.x - player.x) || -player.facing) * pet.now.speed * dt, 0);
  }
  if (gap <= 0) return;
  const point = (!pet.sees && nextPoint(paths, map, pet.x, pet.y)) || goal;
  const far = distance(pet, point) || 1;
  const speed = target ? pet.now.speed : Math.max(pet.now.speed, stats.speed * PET.hurry);
  const stride = Math.min(speed * dt, gap);
  if (Math.abs(point.x - pet.x) > 2) pet.facing = Math.sign(point.x - pet.x);
  moveBody(map, pet, ((point.x - pet.x) / far) * stride, ((point.y - pet.y) / far) * stride);
}

// Remembers which way it hit, so you can see it.
function strike(run, pet, { x, y }) {
  const far = distance(pet, { x, y }) || 1;
  pet.struckAt = run.time;
  pet.struckX = (x - pet.x) / far;
  pet.struckY = (y - pet.y) / far;
  if (Math.abs(x - pet.x) > 2) pet.facing = Math.sign(x - pet.x);
}

function sweep(run, pet, now) {
  if (!hurtAround(run, pet.x, pet.y, now)) return false;
  run.events.push({ type: 'sweep', x: pet.x, y: pet.y, radius: now.area });
  return true;
}

// What each way of fighting does when it goes off. False if there was nothing to hit.
const WAYS = {
  bite(run, pet, now) {
    const near = [];
    visitNear(run.crowd, pet.x, pet.y, pet.radius + now.area + WIDEST, (monster) => {
      const gap = distance(pet, monster) - pet.radius - monster.radius;
      if (monster.hp > 0 && gap <= now.area) near.push({ monster, gap });
    });
    if (near.length === 0) return false;
    near.sort((a, b) => a.gap - b.gap);
    strike(run, pet, near[0].monster);
    for (const { monster } of near.slice(0, now.count)) {
      const far = distance(pet, monster) || 1;
      hurtMonster(run, monster, now.damage, now.knockback, (monster.x - pet.x) / far, (monster.y - pet.y) / far);
    }
    return true;
  },

  sweep,

  shoot(run, pet, now, { look }) {
    const target = throwAt(run, now, pet, look);
    if (target) strike(run, pet, target);
    return Boolean(target);
  },

  dash(run, pet, now, { lands = false }) {
    // Only where it can also walk: it doesn't jump over water.
    const target = chooseTarget(run, { range: now.range, area: pet.feet - 1 }, pet, isSolid);
    if (!target) return false;
    const far = distance(pet, target) || 1;
    const left = lands ? far : far + OVERRUN;
    pet.dash = { dirX: (target.x - pet.x) / far, dirY: (target.y - pet.y) / far, left, now, lands, hit: [] };
    if (pet.dash.dirX !== 0) pet.facing = Math.sign(pet.dash.dirX);
    pet.safe = Math.max(pet.safe, left / now.speed + 0.2);
    return true;
  },
};

function stepDash(run, dt) {
  const { map, pet, crowd } = run;
  const { dash } = pet;
  const { dirX, dirY, now, lands, hit } = dash;
  const stride = Math.min(now.speed * dt, dash.left);
  moveBody(map, pet, dirX * stride, dirY * stride);
  dash.left -= stride;
  if (!lands) {
    visitNear(crowd, pet.x, pet.y, now.area + WIDEST, (monster) => {
      if (monster.hp <= 0 || hit.includes(monster) || distance(pet, monster) > now.area + monster.radius) return;
      hit.push(monster);
      hurtMonster(run, monster, now.damage, now.knockback, dirX, dirY);
    });
  }
  if (dash.left > 0) return;
  if (lands) sweep(run, pet, now);
  pet.dash = null;
  pet.look = 0;
}
