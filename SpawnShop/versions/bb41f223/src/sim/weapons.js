import { WEAPONS } from '../data/weapons.js';
import { WIDEST } from '../data/monsters.js';
import { isTall, pathIsClear, TILE } from './map.js';
import { visitNear } from './crowd.js';
import { hurtMonster } from './monsters.js';
import { workOut } from './stats.js';

const FAN = 0.2; // the angle between knives thrown together

// `now` holds the weapon's numbers, worked out from its level and your stats.
export function createWeapon(kind) {
  return { kind, wait: WEAPONS[kind].start.cooldown, now: null, angle: 0, fromAngle: 0 };
}

export function weaponAt(kind, level, stats) {
  const { start, levels } = WEAPONS[kind];
  const now = workOut(start, levels.slice(0, level).flatMap(({ changes }) => changes));
  now.damage = Math.max(1, Math.round(now.damage * stats.damage));
  now.cooldown /= stats.haste;
  now.area *= stats.area;
  now.count += stats.extra;
  if (now.spin) now.spin *= stats.haste;
  return now;
}

// The monster nearest to `from` that is close enough and not behind anything that
// `stops` what's coming (isTall or isSolid).
export function chooseTarget(run, { range, area }, from = run.player, stops = isTall) {
  const { map, crowd } = run;
  let best = null;
  let nearest = range;
  visitNear(crowd, from.x, from.y, range, (monster) => {
    if (monster.hp <= 0) return;
    const distance = Math.hypot(monster.x - from.x, monster.y - from.y);
    if (distance >= nearest) return;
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
    pierce: now.pierce,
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

// What each weapon does when it goes off. False if there was nothing to hit.
const GO_OFF = {
  knife(run, now) {
    return throwAt(run, now, run.player, 'knife') !== null;
  },

  lightning(run, now) {
    const { player, crowd, rng } = run;
    const near = [];
    visitNear(crowd, player.x, player.y, now.range, (monster) => {
      if (monster.hp > 0 && Math.hypot(monster.x - player.x, monster.y - player.y) < now.range) near.push(monster);
    });
    if (near.length === 0) return false;
    for (let i = 0; i < now.count && near.length > 0; i++) {
      const [{ x, y }] = near.splice(Math.floor(rng() * near.length), 1);
      run.events.push({ type: 'bolt', x, y });
      hurtAround(run, x, y, now);
    }
    return true;
  },

  ring(run, now) {
    return hurtAround(run, run.player.x, run.player.y, now, true);
  },
};

// Everyone whose body is within `now.area` of a point. True if that was anyone.
export function hurtAround(run, x, y, now, burn = false) {
  let any = false;
  visitNear(run.crowd, x, y, now.area + WIDEST, (monster) => {
    const dx = monster.x - x;
    const dy = monster.y - y;
    const distance = Math.hypot(dx, dy);
    if (monster.hp <= 0 || distance > now.area + monster.radius) return;
    any = true;
    hurtMonster(run, monster, now.damage, now.knockback, dx / (distance || 1), dy / (distance || 1), burn);
  });
  return any;
}

// Where stone number `i` is, for a weapon turned to `angle`.
export function stoneAt(player, { count, distance }, angle, i) {
  const at = angle + (i / count) * Math.PI * 2;
  return { x: player.x + Math.cos(at) * distance, y: player.y + Math.sin(at) * distance };
}

// Stones never stop. Instead, the same stone can't hit the same monster again
// right away. Other stones can, so one more stone always means more damage.
function stepStones(run, weapon, dt) {
  const { now } = weapon;
  weapon.fromAngle = weapon.angle;
  weapon.angle += now.spin * dt;
  for (let i = 0; i < now.count; i++) {
    const { x, y } = stoneAt(run.player, now, weapon.angle, i);
    visitNear(run.crowd, x, y, now.area + WIDEST, (monster) => {
      if (monster.hp <= 0 || run.time < (monster.stoneRest[i] ?? 0)) return;
      if (Math.hypot(monster.x - x, monster.y - y) > now.area + monster.radius) return;
      monster.stoneRest[i] = run.time + now.cooldown;
      const dx = monster.x - run.player.x;
      const dy = monster.y - run.player.y;
      const distance = Math.hypot(dx, dy) || 1;
      hurtMonster(run, monster, now.damage, now.knockback, dx / distance, dy / distance);
    });
  }
}

export function stepWeapons(run, dt) {
  for (const weapon of run.weapons) {
    if (weapon.kind === 'stones') {
      stepStones(run, weapon, dt);
      continue;
    }
    weapon.wait -= dt;
    if (weapon.wait > 0) continue;
    if (GO_OFF[weapon.kind](run, weapon.now)) weapon.wait += weapon.now.cooldown;
    else weapon.wait = 0; // ready, so it goes off the moment something comes close
  }
}

export function stepProjectiles(run, dt) {
  for (const projectile of run.projectiles) stepProjectile(run, projectile, dt);
  run.projectiles = run.projectiles.filter((projectile) => projectile.life > 0);
  run.monsters = run.monsters.filter((monster) => monster.hp > 0);
}

function stepProjectile(run, projectile, dt) {
  const { damage, knockback, speed, area, burst } = projectile.now;
  projectile.fromX = projectile.x;
  projectile.fromY = projectile.y;
  projectile.x += projectile.dirX * speed * dt;
  projectile.y += projectile.dirY * speed * dt;
  projectile.life -= dt;
  if (isTall(run.map, Math.floor(projectile.x / TILE), Math.floor(projectile.y / TILE))) {
    projectile.life = 0;
    if (burst) burstAt(run, projectile, projectile.fromX, projectile.fromY);
    return;
  }
  const { shows, dirX, dirY } = projectile;
  if (shows && !burst) showPath(run, shows, projectile, projectile, dirX, dirY, speed * dt);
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
    hurtMonster(run, monster, damage, knockback, dirX, dirY);
    projectile.hit.push(monster);
    if (projectile.pierce-- > 0) return false;
    projectile.life = 0;
    return true;
  });
  if (burst && projectile.life <= 0) burstAt(run, projectile, projectile.x, projectile.y);
}

function burstAt(run, { now, shows, dirX }, x, y) {
  hurtAround(run, x, y, { ...now, area: now.burst });
  showAttack(run, shows, { x, y, facing: Math.sign(dirX) || 1 }, now.burst);
}
