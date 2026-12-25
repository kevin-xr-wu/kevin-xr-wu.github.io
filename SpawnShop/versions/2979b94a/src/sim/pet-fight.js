// How your pet walks and fights. It goes for monsters that come close to you, and
// otherwise stays by your side. It stops where its attacks reach a monster but the
// monster can't touch it.

import { PET, PETS } from '../data/pets.js';
import { WIDEST } from '../data/monsters.js';
import { moveBody } from './move.js';
import { isSolid, isTall, pathIsClear } from './map.js';
import { nextPoint } from './paths.js';
import { visitNear } from './crowd.js';
import { hurtMonster } from './monsters.js';
import { chooseTarget, hurtAround, showPath, throwAt } from './weapons.js';
import { bringPet } from './pets.js';

const LOOK_EVERY = 8; // steps between looks around
const OVERRUN = 14; // how far past its target a dash goes
const APART = 4; // the gap a pet leaves when it can't stand beside a monster
const UNSETTLE = 4; // how far off a pet has to be before it moves to a better place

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
    pet.sees = pathIsClear(run.map, pet.x, pet.y, player.x, player.y, pet.feet - 1, isSolid);
    if (pet.target) pet.side = chooseSide(run.map, pet, pet.target);
  }
  if (pet.attack) stepAttack(run, dt);
  if (!standsStill(pet)) walk(run, dt);
  for (const move of pet.moves) {
    if (move.wait > 0) continue;
    const about = PETS[pet.kind].moves[move.id];
    if (pet.attack && about.way !== 'sweep') continue; // one at a time
    const look = `${pet.kind}-${move.id}`;
    if (WAYS[about.way](run, pet, move.now, look, about)) move.wait = move.now.cooldown;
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
    // Narrower than the pet, because it slides past a corner that's a little in the way.
    if (far >= nearest || !pathIsClear(map, pet.x, pet.y, monster.x, monster.y, pet.feet / 2, isSolid)) return;
    nearest = far;
    best = monster;
  });
  return best;
}

function walk({ map, paths, player, pet, stats }, dt) {
  if (pet.target) return walkBeside(map, pet, pet.target, dt);
  const gap = distance(pet, player) - PET.near;
  if (gap < -PET.near / 2) {
    // Out from under your feet, to whichever side it's on.
    moveBody(map, pet, (Math.sign(pet.x - player.x) || -player.facing) * pet.now.speed * dt, 0);
  }
  if (gap <= 0) return;
  const point = (!pet.sees && nextPoint(paths, map, pet.x, pet.y)) || player;
  const speed = Math.max(pet.now.speed, stats.speed * PET.hurry);
  turnTo(pet, point.x);
  walkTo(map, pet, point, Math.min(speed * dt, gap));
}

function walkTo(map, pet, point, stride) {
  const far = distance(pet, point) || 1;
  moveBody(map, pet, ((point.x - pet.x) / far) * stride, ((point.y - pet.y) / far) * stride);
}

// Close attacks go straight left or right, so it stands level with the monster, as far
// off as it can still hit it. When the monster comes closer it steps back.
const spotBeside = (pet, target, side) => ({ x: target.x + side * (pet.now.stand + target.radius), y: target.y });

// The side it's on already, unless there's a wall in the way.
function chooseSide(map, pet, target) {
  const nearer = Math.sign(pet.x - target.x) || -pet.facing;
  const free = (side) => {
    const { x, y } = spotBeside(pet, target, side);
    return pathIsClear(map, pet.x, pet.y, x, y, pet.feet - 1, isSolid);
  };
  return [nearer, -nearer].find(free) ?? 0;
}

function walkBeside(map, pet, target, dt) {
  const apart = pet.now.stand + target.radius;
  const spot = spotBeside(pet, target, pet.side);
  // With no side free it goes up to the monster, but not so close that they touch.
  const off = pet.side === 0 ? Math.max(0, distance(pet, target) - pet.radius - target.radius - APART) : distance(pet, spot);
  turnTo(pet, target.x);
  if (off < 0.5) pet.settled = true;
  if (off > UNSETTLE) pet.settled = false;
  if (pet.settled) return;
  const speed = pet.now.speed * (distance(pet, target) < apart ? PET.backOff : 1);
  walkTo(map, pet, spot, Math.min(speed * dt, off));
}

// It never turns round in the middle of an attack.
function turnTo(pet, x) {
  if (!pet.attack && Math.abs(x - pet.x) > 2) pet.facing = Math.sign(x - pet.x);
}

const standsStill = ({ attack }) => attack?.way === 'bite' && attack.age < PET.attack.windUp + PET.attack.strike;

// An attack hurts nothing until its wind-up is over.
function stepAttack(run, dt) {
  const { pet } = run;
  const { attack } = pet;
  const { windUp, strike, recover } = PET.attack;
  attack.age += dt;
  if (attack.age >= windUp && attack.age < windUp + strike) {
    STRIKES[attack.way](run, pet, attack);
    attack.struck = true;
  }
  if (attack.age >= windUp + strike + recover) pet.attack = null;
}

const STRIKES = {
  bite(run, pet, { now, look, hit, struck }) {
    if (!struck) showAttack(run, look, pet, now.width);
    if (hit.length >= now.count) return;
    const near = [];
    visitBox(run, pet, now, (monster, side) => {
      if (side === pet.facing && !hit.includes(monster)) near.push(monster);
    });
    near.sort((a, b) => distance(pet, a) - distance(pet, b));
    for (const monster of near.slice(0, now.count - hit.length)) {
      hit.push(monster);
      const far = distance(pet, monster) || 1;
      hurtMonster(run, monster, now.damage, now.knockback, (monster.x - pet.x) / far, (monster.y - pet.y) / far);
    }
  },

  shoot(run, pet, attack) {
    if (!attack.struck) throwAt(run, attack.now, pet, attack.thrown, attack.look);
  },
};

// Every monster whose body reaches into the pet's hit box, and on which side of the
// pet that is. The box starts at the pet's middle, so what's behind it is safe.
function visitBox({ map, crowd }, pet, { area, width }, visit) {
  visitNear(crowd, pet.x, pet.y, area + width / 2 + WIDEST, (monster) => {
    if (monster.hp <= 0) return;
    const side = Math.sign(monster.x - pet.x) || pet.facing;
    const past = Math.max(0, Math.abs(monster.x - pet.x) - area);
    const beside = Math.max(0, Math.abs(monster.y - pet.y) - width / 2);
    if (Math.hypot(past, beside) > monster.radius) return;
    if (pathIsClear(map, pet.x, pet.y, monster.x, monster.y, 1, isTall)) visit(monster, side);
  });
}

// So you can see what an attack covers. `look` names its pictures, and `size` is how
// wide its box is or how far it reaches around the pet.
function showAttack(run, look, { x, y, facing }, size) {
  run.events.push({ type: 'attack', look, x, y, facing, size });
}

function sweep(run, pet, now, look) {
  if (!hurtAround(run, pet.x, pet.y, now)) return false;
  pet.sweptAt = run.time;
  showAttack(run, look, pet, now.area);
  return true;
}

// What each way of fighting does when it goes off. False if there was nothing to hit.
const WAYS = {
  bite(run, pet, now, look) {
    let nearest = Infinity;
    let facing = 0;
    visitBox(run, pet, now, (monster, side) => {
      const far = distance(pet, monster);
      if (far >= nearest) return;
      nearest = far;
      facing = side;
    });
    if (facing === 0) return false;
    pet.facing = facing;
    pet.attack = { way: 'bite', now, look, age: 0, struck: false, hit: [] };
    return true;
  },

  sweep,

  shoot(run, pet, now, look, { look: thrown }) {
    const target = chooseTarget(run, now, pet);
    if (!target) return false;
    turnTo(pet, target.x);
    pet.attack = { way: 'shoot', now, look, age: 0, struck: false, thrown };
    return true;
  },

  dash(run, pet, now, look, { lands = false }) {
    // Only where it can also walk: it doesn't jump over water.
    const target = chooseTarget(run, { range: now.range, area: pet.feet - 1 }, pet, isSolid);
    if (!target) return false;
    const far = distance(pet, target) || 1;
    const left = lands ? far : far + OVERRUN;
    pet.dash = { dirX: (target.x - pet.x) / far, dirY: (target.y - pet.y) / far, left, now, look, lands, hit: [], gone: 0 };
    if (pet.dash.dirX !== 0) pet.facing = Math.sign(pet.dash.dirX);
    pet.safe = Math.max(pet.safe, left / now.speed + 0.2);
    return true;
  },
};

function stepDash(run, dt) {
  const { map, pet, crowd } = run;
  const { dash } = pet;
  const { dirX, dirY, now, look, lands, hit } = dash;
  const stride = Math.min(now.speed * dt, dash.left);
  moveBody(map, pet, dirX * stride, dirY * stride);
  dash.left -= stride;
  if (!lands) {
    // At a wall it slides along, or stops.
    const [wentX, wentY] = [pet.x - pet.fromX, pet.y - pet.fromY];
    const went = Math.hypot(wentX, wentY);
    if (went > 0) showPath(run, look, dash, pet, wentX / went, wentY / went, went);
    visitNear(crowd, pet.x, pet.y, now.area + WIDEST, (monster) => {
      if (monster.hp <= 0 || hit.includes(monster) || distance(pet, monster) > now.area + monster.radius) return;
      hit.push(monster);
      hurtMonster(run, monster, now.damage, now.knockback, dirX, dirY);
    });
  }
  if (dash.left > 0) return;
  if (lands) {
    hurtAround(run, pet.x, pet.y, now);
    pet.sweptAt = run.time;
    showAttack(run, look, pet, now.area); // even with nobody there
  }
  pet.dash = null;
  pet.look = 0;
}
