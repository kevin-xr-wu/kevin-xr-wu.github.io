// What everything that attacks shares: choosing a target, throwing things, and hurting
// what's around a spot. When your own weapon goes off, and at what, is in hand.js.

import { WIDEST } from '../data/monsters.js';
import { HAND } from '../data/weapons.js';
import { isTall, pathIsClear, TILE } from './map.js';
import { visitNear } from './crowd.js';
import { hurtForage, visitForage } from './forage.js';
import { hurtMonster, pinMonster } from './monsters.js';

const GUESSES = 4; // monsters looked at to find a group
const USUAL = 8; // radius

// The monster nearest to `from` that is close enough and not behind anything that
// `stops` what's coming (isTall or isSolid). It leaves out the ones in `not`. The body of a huge
// one is much closer than its middle.
export function chooseTarget(run, { range, area }, from = run.player, stops = isTall, not = []) {
  const { map, crowd } = run;
  let best = null;
  let nearest = range;
  visitNear(crowd, from.x, from.y, range + WIDEST - USUAL, (monster) => {
    if (monster.hp <= 0) return;
    const distance = Math.hypot(monster.x - from.x, monster.y - from.y) - Math.max(0, monster.radius - USUAL);
    if (distance >= nearest || not.includes(monster)) return;
    if (!pathIsClear(map, from.x, from.y, monster.x, monster.y, area, stops)) return;
    nearest = distance;
    best = monster;
  });
  return best;
}

// Of a few random monsters in range, the one with the most others around it.
export function chooseGroup({ crowd, rng }, from, { range, area }) {
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const near = [];
  visitNear(crowd, from.x, from.y, range, (monster) => {
    if (monster.hp > 0 && gap(monster, from) < range) near.push(monster);
  });
  let best = null;
  let most = 0;
  for (let i = 0; i < GUESSES && near.length > 0; i++) {
    const [monster] = near.splice(Math.floor(rng() * near.length), 1);
    let around = 0;
    visitNear(crowd, monster.x, monster.y, area, (other) => {
      if (other.hp > 0 && gap(monster, other) < area) around++;
    });
    if (around <= most) continue;
    most = around;
    best = monster;
  }
  return best;
}

// `look` is which picture it gets, and `shows` names the pictures of what it covers, if
// any: its path, or the burst at the end of it. `aim` is what it was thrown at, if that's
// something to gather: it goes no further than that.
export function launch(run, now, { x, y }, angle, { look, shows = null, aim = null }) {
  run.projectiles.push({
    look,
    shows,
    aim,
    gone: 0, // how far it has flown
    x, y,
    fromX: x, fromY: y,
    dirX: Math.cos(angle), dirY: Math.sin(angle),
    now,
    life: now.life,
    pierce: now.pierce ?? 0,
    jumps: now.jumps ?? 0, // left
    back: false, // it's on its way back to you
    hit: [], // monsters it has already gone through
  });
}

// So you can see the path something hits along. `went` is how far it came this step and
// `mover.gone` how far in all.
export function showPath(run, look, mover, { x, y }, dirX, dirY, went) {
  const from = mover.gone;
  mover.gone += went;
  run.events.push({ type: 'path', look, x, y, dirX, dirY, from, to: mover.gone });
}

// So you can see what an attack covers. `look` names its pictures, and `size` is how
// wide the box is or how far it reaches all around. `angle` is for the ones that are drawn in
// every direction.
export function showAttack(run, look, { x, y, facing = 1 }, size, angle = 0) {
  run.events.push({ type: 'attack', look, x, y, facing, size, angle });
}

// Throws `now.count` things from someone at the nearest monster, which it returns.
export function throwAt(run, now, from, look, shows = null) {
  const target = chooseTarget(run, now, from);
  if (!target) return null;
  const middle = Math.atan2(target.y - from.y, target.x - from.x);
  for (let i = 0; i < now.count; i++) launch(run, now, from, middle + (i - (now.count - 1) / 2) * HAND.fan, { look, shows });
  return target;
}

// One hit of what `now` describes.
export function strike(run, monster, now, dirX, dirY) {
  hurtMonster(run, monster, now.damage, now.knockback, dirX, dirY, now.look);
  if (now.pin) pinMonster(run, monster, now.pin);
}

// Everyone whose body is within `now.area` of a point, except for `not`. True if that was
// anyone. Your own weapon also breaks what you can gather there.
export function hurtAround(run, x, y, now, not = null) {
  let any = false;
  const away = (one) => {
    const far = Math.hypot(one.x - x, one.y - y) || 1;
    return [(one.x - x) / far, (one.y - y) / far];
  };
  visitNear(run.crowd, x, y, now.area + WIDEST, (monster) => {
    if (monster.hp <= 0 || monster === not || Math.hypot(monster.x - x, monster.y - y) > now.area + monster.radius) return;
    any = true;
    strike(run, monster, now, ...away(monster));
  });
  if (now.gathers) visitForage(run, x, y, now.area, (node) => hurtForage(run, node, now.damage, ...away(node), now.look));
  return any;
}

export function stepProjectiles(run, dt) {
  for (const projectile of run.projectiles) stepProjectile(run, projectile, dt);
  run.projectiles = run.projectiles.filter((projectile) => projectile.life > 0);
  run.monsters = run.monsters.filter((monster) => monster.hp > 0);
}

function stepProjectile(run, projectile, dt) {
  const { speed, area, burst } = projectile.now;
  if (projectile.back && comeBack(run, projectile)) return;
  const stride = speed * (projectile.back ? HAND.back.hurry : 1) * dt;
  projectile.fromX = projectile.x;
  projectile.fromY = projectile.y;
  projectile.x += projectile.dirX * stride;
  projectile.y += projectile.dirY * stride;
  projectile.life -= dt;
  // One that comes back flies over everything, so it always gets there.
  if (!projectile.back && isTall(run.map, Math.floor(projectile.x / TILE), Math.floor(projectile.y / TILE))) {
    projectile.x = projectile.fromX;
    projectile.y = projectile.fromY;
    if (burst) burstAt(run, projectile, projectile.x, projectile.y);
    turnBack(projectile);
    return;
  }
  const { shows, dirX, dirY } = projectile;
  if (shows && !burst) showPath(run, shows, projectile, projectile, dirX, dirY, stride);
  visitNear(run.crowd, projectile.x, projectile.y, area + WIDEST, (monster) => {
    if (monster.hp <= 0 || projectile.hit.includes(monster)) return false;
    const reach = area + monster.radius;
    const dx = monster.x - projectile.x;
    const dy = monster.y - projectile.y;
    if (dx * dx + dy * dy > reach * reach) return false;
    if (burst) {
      projectile.life = 0;
      return true;
    }
    return hit(run, projectile, monster);
  });
  if (projectile.now.gathers) passForage(run, projectile);
  if (projectile.life > 0) return;
  if (burst) burstAt(run, projectile, projectile.x, projectile.y);
  else turnBack(projectile);
}

// What your own weapon throws also hits what it flies past on the ground. Fire only goes off there
// if that's what it was thrown at.
function passForage(run, projectile) {
  const { x, y, dirX, dirY, now, aim, hit: before } = projectile;
  visitForage(run, x, y, now.area, (node) => {
    if (before.includes(node)) return;
    before.push(node);
    if (!now.burst) hurtForage(run, node, now.damage, dirX, dirY, now.look);
    if (node === aim && !projectile.back) projectile.life = 0;
  });
}

// What a hit does. True if that's as far as it goes in this direction.
function hit(run, projectile, monster) {
  const { now, dirX, dirY } = projectile;
  projectile.hit.push(monster);
  strike(run, monster, now, dirX, dirY);
  if (projectile.back) return false; // it goes through everyone
  if (projectile.jumps > 0 && jumpOn(run, projectile)) return true;
  if (now.returns || projectile.pierce-- > 0) return false;
  projectile.life = 0;
  return true;
}

// Off to the nearest monster it hasn't hit yet, if there is one.
function jumpOn(run, projectile) {
  const { now, hit: before } = projectile;
  const next = chooseTarget(run, { range: HAND.jump, area: now.area }, projectile, isTall, before);
  if (!next) return false;
  const far = Math.hypot(next.x - projectile.x, next.y - projectile.y) || 1;
  projectile.dirX = (next.x - projectile.x) / far;
  projectile.dirY = (next.y - projectile.y) / far;
  projectile.life = now.life;
  projectile.jumps--;
  return true;
}

// The end of the way out. It can hit the same monsters again on the way back.
function turnBack(projectile) {
  const returns = projectile.now.returns && !projectile.back;
  projectile.back = projectile.back || Boolean(returns);
  projectile.life = returns ? HAND.back.life : 0;
  if (returns) projectile.hit = [];
}

// Keeps it heading for you. True once you've caught it.
function comeBack({ player }, projectile) {
  const dx = player.x - projectile.x;
  const dy = player.y - projectile.y;
  const far = Math.hypot(dx, dy);
  if (far < HAND.back.reach) {
    projectile.life = 0;
    return true;
  }
  projectile.dirX = dx / far;
  projectile.dirY = dy / far;
  return false;
}

function burstAt(run, { now, shows, dirX }, x, y) {
  hurtAround(run, x, y, { ...now, area: now.burst });
  showAttack(run, shows, { x, y, facing: Math.sign(dirX) || 1 }, now.burst);
}
