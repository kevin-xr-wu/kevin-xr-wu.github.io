// What everything that attacks shares: choosing a target, throwing things, and hurting
// what's around a spot. How your own knife is thrown is in knife.js.

import { KNIFE } from '../data/knife.js';
import { WIDEST } from '../data/monsters.js';
import { isTall, pathIsClear, TILE } from './map.js';
import { visitNear } from './crowd.js';
import { hurtMonster, pinMonster } from './monsters.js';

const FAN = 0.2; // the angle between things thrown together

// The monster nearest to `from` that is close enough and not behind anything that
// `stops` what's coming (isTall or isSolid). It leaves out the ones in `not`.
export function chooseTarget(run, { range, area }, from = run.player, stops = isTall, not = []) {
  const { map, crowd } = run;
  let best = null;
  let nearest = range;
  visitNear(crowd, from.x, from.y, range, (monster) => {
    if (monster.hp <= 0) return;
    const distance = Math.hypot(monster.x - from.x, monster.y - from.y);
    if (distance >= nearest || not.includes(monster)) return;
    if (!pathIsClear(map, from.x, from.y, monster.x, monster.y, area, stops)) return;
    nearest = distance;
    best = monster;
  });
  return best;
}

// `look` is which picture it gets, and `shows` names the pictures of what it covers, if
// any: its path, or the burst at the end of it.
export function launch(run, now, x, y, dirX, dirY, look = 'knife', shows = null) {
  run.projectiles.push({
    look,
    shows,
    gone: 0, // how far it has flown
    x, y,
    fromX: x, fromY: y,
    dirX, dirY,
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
// wide the box is or how far it reaches all around.
export function showAttack(run, look, { x, y, facing }, size) {
  run.events.push({ type: 'attack', look, x, y, facing, size });
}

// Throws `now.count` things from someone at the nearest monster, which it returns.
export function throwAt(run, now, from, look, shows = null) {
  const target = chooseTarget(run, now, from);
  if (!target) return null;
  const { x, y } = from;
  const middle = Math.atan2(target.y - y, target.x - x);
  for (let i = 0; i < now.count; i++) {
    const angle = middle + (i - (now.count - 1) / 2) * FAN;
    launch(run, now, x, y, Math.cos(angle), Math.sin(angle), look, shows);
  }
  return target;
}

// Throws `count` things in every direction from a spot.
export function throwAround(run, now, { x, y }, count, look, turn = 0) {
  for (let i = 0; i < count; i++) {
    const angle = turn + (i / count) * Math.PI * 2;
    launch(run, now, x, y, Math.cos(angle), Math.sin(angle), look);
  }
}

// Everyone whose body is within `now.area` of a point, except for `not`. True if that was
// anyone.
export function hurtAround(run, x, y, now, not = null) {
  let any = false;
  visitNear(run.crowd, x, y, now.area + WIDEST, (monster) => {
    const dx = monster.x - x;
    const dy = monster.y - y;
    const distance = Math.hypot(dx, dy);
    if (monster.hp <= 0 || monster === not || distance > now.area + monster.radius) return;
    any = true;
    hurtMonster(run, monster, now.damage, now.knockback, dx / (distance || 1), dy / (distance || 1), now.look);
  });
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
  const stride = speed * (projectile.back ? KNIFE.back.hurry : 1) * dt;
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
  if (projectile.life > 0) return;
  if (burst) burstAt(run, projectile, projectile.x, projectile.y);
  else turnBack(projectile);
}

// What a hit does. True if that's as far as it goes in this direction.
function hit(run, projectile, monster) {
  const { now, dirX, dirY } = projectile;
  const first = projectile.hit.length === 0;
  projectile.hit.push(monster);
  hurtMonster(run, monster, now.damage, now.knockback, dirX, dirY, now.look);
  if (now.pin) pinMonster(run, monster, now.pin);
  if (now.smash) {
    hurtAround(run, monster.x, monster.y, now.smash, monster);
    run.events.push({ type: 'burst', x: monster.x, y: monster.y, size: now.smash.area });
  }
  if (projectile.back) return false; // it goes through everyone
  if (first && now.shard) breakOff(run, projectile, monster);
  if (projectile.jumps > 0 && jumpOn(run, projectile)) return true;
  if (now.returns || projectile.pierce-- > 0) return false;
  projectile.life = 0;
  return true;
}

// Shards fly on from the monster in a fan.
function breakOff(run, { x, y, dirX, dirY, now: { shard } }, monster) {
  const middle = Math.atan2(dirY, dirX);
  for (let i = 0; i < shard.count; i++) {
    const angle = middle + (i - (shard.count - 1) / 2) * KNIFE.shard.spread;
    launch(run, shard, x, y, Math.cos(angle), Math.sin(angle), 'shard');
    run.projectiles.at(-1).hit.push(monster);
  }
}

// Off to the nearest monster it hasn't hit yet, if there is one.
function jumpOn(run, projectile) {
  const { now, hit: before } = projectile;
  const next = chooseTarget(run, { range: KNIFE.jump, area: now.area }, projectile, isTall, before);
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
  projectile.life = returns ? KNIFE.back.life : 0;
  if (returns) projectile.hit = [];
}

// Keeps it heading for you. True once you've caught it.
function comeBack({ player, knife }, projectile) {
  const dx = player.x - projectile.x;
  const dy = player.y - projectile.y;
  const far = Math.hypot(dx, dy);
  if (far < KNIFE.back.reach) {
    projectile.life = 0;
    knife.wait = Math.max(Math.min(knife.wait, 0), knife.wait - projectile.now.catches);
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
