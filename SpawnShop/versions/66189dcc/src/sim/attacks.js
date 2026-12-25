// The attacks of pets and allies. Each move works in one of a few ways, which
// data/pets.js explains.

import { COMPANION, COMPANIONS } from '../data/companions.js';
import { WIDEST } from '../data/monsters.js';
import { moveBody } from './move.js';
import { isSolid, isTall, pathIsClear } from './map.js';
import { visitNear } from './crowd.js';
import { hurtMonster } from './monsters.js';
import { distance, turnTo } from './walk.js';
import { chooseTarget, hurtAround, showAttack, showPath, throwAt } from './weapons.js';

const OVERRUN = 14; // how far past its target a dash goes
const GUESSES = 4; // monsters that a drop looks at to find a group

// Every move that is ready goes off if there is something to hit.
export function useMoves(run, body) {
  for (const move of body.moves) {
    if (move.wait > 0) continue;
    const about = COMPANIONS[body.kind].moves[move.id];
    if (body.attack && about.way !== 'sweep') continue; // one at a time
    const look = `${body.kind}-${move.id}`;
    if (WAYS[about.way](run, body, move.now, look, about)) move.wait = move.now.cooldown;
    if (body.dash) return;
  }
}

// It stands still for a close attack until the strike is over.
export const standsStill = ({ attack }) => attack?.way === 'bite' && attack.age < COMPANION.attack.windUp + COMPANION.attack.strike;

// An attack hurts nothing until its wind-up is over.
export function stepAttack(run, body, dt) {
  const { attack } = body;
  if (!attack) return;
  const { windUp, strike, recover } = COMPANION.attack;
  attack.age += dt;
  if (attack.age >= windUp && attack.age < windUp + strike) {
    STRIKES[attack.way](run, body, attack);
    attack.struck = true;
  }
  if (attack.age >= windUp + strike + recover) body.attack = null;
}

const STRIKES = {
  bite(run, body, { now, look, hit, struck }) {
    if (!struck) showAttack(run, look, body, now.width);
    if (hit.length >= now.count) return;
    const near = [];
    visitBox(run, body, now, (monster, side) => {
      if (side === body.facing && !hit.includes(monster)) near.push(monster);
    });
    near.sort((a, b) => distance(body, a) - distance(body, b));
    for (const monster of near.slice(0, now.count - hit.length)) {
      hit.push(monster);
      const far = distance(body, monster) || 1;
      hurtMonster(run, monster, now.damage, now.knockback, (monster.x - body.x) / far, (monster.y - body.y) / far, look);
    }
  },

  shoot(run, body, attack) {
    if (!attack.struck) throwAt(run, attack.now, body, attack.thrown, attack.look);
  },

  // Where the monster it was meant for is by now.
  drop(run, { facing }, { now, look, target: { x, y }, struck }) {
    if (struck) return;
    hurtAround(run, x, y, now);
    showAttack(run, look, { x, y, facing }, now.area);
  },
};

// Every monster whose body reaches into its hit box, and on which side of it that is.
// The box starts at its middle, so what's behind it is safe.
function visitBox({ map, crowd }, body, { area, width }, visit) {
  visitNear(crowd, body.x, body.y, area + width / 2 + WIDEST, (monster) => {
    if (monster.hp <= 0) return;
    const side = Math.sign(monster.x - body.x) || body.facing;
    const past = Math.max(0, Math.abs(monster.x - body.x) - area);
    const beside = Math.max(0, Math.abs(monster.y - body.y) - width / 2);
    if (Math.hypot(past, beside) > monster.radius) return;
    if (pathIsClear(map, body.x, body.y, monster.x, monster.y, 1, isTall)) visit(monster, side);
  });
}

function sweep(run, body, now, look) {
  if (!hurtAround(run, body.x, body.y, now)) return false;
  body.sweptAt = run.time;
  showAttack(run, look, body, now.area);
  return true;
}

// What each way of fighting does when it goes off. False if there was nothing to hit.
const WAYS = {
  bite(run, body, now, look) {
    let nearest = Infinity;
    let facing = 0;
    visitBox(run, body, now, (monster, side) => {
      const far = distance(body, monster);
      if (far >= nearest) return;
      nearest = far;
      facing = side;
    });
    if (facing === 0) return false;
    body.facing = facing;
    body.attack = { way: 'bite', now, look, age: 0, struck: false, hit: [] };
    return true;
  },

  sweep,

  shoot(run, body, now, look, { look: thrown }) {
    const target = chooseTarget(run, now, body);
    if (!target) return false;
    turnTo(body, target.x);
    body.attack = { way: 'shoot', now, look, age: 0, struck: false, thrown };
    return true;
  },

  // It comes from above, so walls don't stop it.
  drop(run, body, now, look) {
    const target = chooseGroup(run, body, now);
    if (!target) return false;
    turnTo(body, target.x);
    body.attack = { way: 'drop', now, look, age: 0, struck: false, target };
    return true;
  },

  dash(run, body, now, look, { lands = false }) {
    // Only where it can also walk: it doesn't jump over water.
    const target = chooseTarget(run, { range: now.range, area: body.feet - 1 }, body, isSolid);
    if (!target) return false;
    const far = distance(body, target) || 1;
    const left = lands ? far : far + OVERRUN;
    body.dash = { dirX: (target.x - body.x) / far, dirY: (target.y - body.y) / far, left, now, look, lands, hit: [], gone: 0 };
    if (body.dash.dirX !== 0) body.facing = Math.sign(body.dash.dirX);
    body.safe = Math.max(body.safe, left / now.speed + 0.2);
    return true;
  },
};

// Of a few random monsters in range, the one with the most others around it.
function chooseGroup({ crowd, rng }, body, { range, area }) {
  const near = [];
  visitNear(crowd, body.x, body.y, range, (monster) => {
    if (monster.hp > 0 && distance(monster, body) < range) near.push(monster);
  });
  let best = null;
  let most = 0;
  for (let i = 0; i < GUESSES && near.length > 0; i++) {
    const [monster] = near.splice(Math.floor(rng() * near.length), 1);
    let around = 0;
    visitNear(crowd, monster.x, monster.y, area, (other) => {
      if (other.hp > 0 && distance(monster, other) < area) around++;
    });
    if (around <= most) continue;
    most = around;
    best = monster;
  }
  return best;
}

export function stepDash(run, body, dt) {
  const { map, crowd } = run;
  const { dash } = body;
  const { dirX, dirY, now, look, lands, hit } = dash;
  const stride = Math.min(now.speed * dt, dash.left);
  moveBody(map, body, dirX * stride, dirY * stride);
  dash.left -= stride;
  if (!lands) {
    // At a wall it slides along, or stops.
    const [wentX, wentY] = [body.x - body.fromX, body.y - body.fromY];
    const went = Math.hypot(wentX, wentY);
    if (went > 0) showPath(run, look, dash, body, wentX / went, wentY / went, went);
    visitNear(crowd, body.x, body.y, now.area + WIDEST, (monster) => {
      if (monster.hp <= 0 || hit.includes(monster) || distance(body, monster) > now.area + monster.radius) return;
      hit.push(monster);
      hurtMonster(run, monster, now.damage, now.knockback, dirX, dirY, look);
    });
  }
  if (dash.left > 0) return;
  if (lands) {
    hurtAround(run, body.x, body.y, now);
    body.sweptAt = run.time;
    showAttack(run, look, body, now.area); // even with nobody there
  }
  body.dash = null;
  body.look = 0;
}
