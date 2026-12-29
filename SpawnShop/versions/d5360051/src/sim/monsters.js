import { KNIFE } from '../data/knife.js';
import { BOSSES } from '../data/bosses.js';
import { ELITE, MONSTERS } from '../data/monsters.js';
import { moveBody } from './move.js';
import { isSolid, pathIsClear } from './map.js';
import { nextPoint } from './paths.js';
import { fileCrowd, pushApart, visitNear } from './crowd.js';
import { dropGem, scatterGems } from './pickups.js';
import { dropGold } from './gold.js';
import { companionsOf } from './companions.js';
import { beatBoss, stepBoss } from './boss.js';
import { createHabit, floats, lastBreath, loseHabit, stepHabit, wallsFor } from './habits.js';

const LOOK_EVERY = 8; // steps between checks for a clear way to you or whoever is with you
const LOOK_FAR = 260;
const FADE = 0.85; // how much of a knockback is left after each step
const EASE_OFF = 0.6; // a push this strong, in game pixels a step, stops a monster
const MOST_PUSH = 3; // game pixels a step, so a tight crowd can't throw anyone
const SLOWEST_WALK = 0.25; // next to its speed. Slower than this it's only being jostled
export const FLASH_TIME = 0.1;

const PLAIN = { size: 1, speed: 1, hp: 1, damage: 1, xp: 1, weight: 1 };
const USUAL = { hp: 1, damage: 1, xp: 1 };
const WIDEST_FEET = 7; // so the big ones still fit wherever there's a way through

export function createMonster(kind, x, y, rng, { elite = false, strength = USUAL } = {}) {
  const base = MONSTERS[kind] ?? BOSSES[kind];
  const more = elite ? ELITE : PLAIN;
  const radius = base.radius * more.size;
  const hp = Math.round(base.hp * more.hp * strength.hp);
  return {
    kind,
    elite,
    x, y,
    fromX: x, fromY: y, // where it was one step ago, for smooth drawing
    radius,
    feet: Math.min(radius, WIDEST_FEET), // its size against walls
    speed: base.speed * more.speed * (1 + (rng() * 2 - 1) * base.speedSpread),
    hp,
    fullHp: hp,
    damage: Math.round(base.damage * more.damage * strength.damage),
    xp: Math.round(base.xp * more.xp * strength.xp),
    weight: base.weight * more.weight,
    knockX: 0, knockY: 0,
    pushX: 0, pushY: 0,
    look: Math.floor(rng() * LOOK_EVERY), // spreads the checks over several steps
    prey: null, // who it goes straight at: you or someone with you. Null while it can't see any
    pinned: 0, // seconds left in which it can't move
    pinnedAt: -Infinity,
    flash: 0,
    walked: 0, // how far in all, for its steps
    still: 0, // seconds since it last got anywhere
    facing: 1,
    habit: createHabit(kind, rng), // what it's up to, for the kinds with something of their own to do
    boss: null, // what sim/boss.js keeps, if it's one
  };
}

// Monsters you've left well behind are gone, so new ones can turn up ahead. A boss stays.
function forgetFarMonsters(run, view) {
  const far = Math.max(view.width, view.height);
  const { x, y } = run.player;
  run.monsters = run.monsters.filter((monster) => monster.boss || Math.hypot(monster.x - x, monster.y - y) < far);
}

// Whoever is nearest, if nothing is in the way.
function choosePrey({ map, player }, companions, monster) {
  const gap = ({ x, y, radius }) => Math.hypot(x - monster.x, y - monster.y) - radius;
  const sees = (body) =>
    gap(body) + body.radius < LOOK_FAR &&
    pathIsClear(map, monster.x, monster.y, body.x, body.y, monster.feet - 1, isSolid);
  const nearer = companions.filter((body) => gap(body) < gap(player)).sort((a, b) => gap(a) - gap(b));
  return nearer.find(sees) ?? (sees(player) ? player : null);
}

export function stepMonsters(run, view, dt) {
  const { map, player, paths, crowd } = run;
  forgetFarMonsters(run, view);
  const { monsters } = run;
  fileCrowd(crowd, monsters);
  for (const monster of monsters) {
    monster.pushX = 0;
    monster.pushY = 0;
  }
  pushApart(crowd);
  run.waiting = monsters.filter(({ habit }) => habit?.stage === 'wait').length;
  const companions = companionsOf(run);
  // Who they never stand on top of. One in the middle of a dash goes past them.
  const solid = [player, ...companions.filter(({ dash }) => !dash)];

  for (const monster of monsters) {
    const gone = Math.hypot(monster.x - monster.fromX, monster.y - monster.fromY);
    monster.walked += gone;
    monster.still = gone < monster.speed * dt * SLOWEST_WALK ? monster.still + dt : 0;
    monster.fromX = monster.x;
    monster.fromY = monster.y;
    monster.flash = Math.max(0, monster.flash - dt);

    if (--monster.look < 0) {
      monster.look = LOOK_EVERY;
      monster.prey = choosePrey(run, companions, monster);
    }
    if (monster.prey !== player && !companions.includes(monster.prey)) monster.prey = null; // it's gone
    const prey = monster.prey ?? player;
    const toX = prey.x - monster.x;
    const toY = prey.y - monster.y;

    // Straight at one of you when nothing is in the way, else along the arrows, which
    // lead to the player.
    const own = monster.boss ? stepBoss(run, monster, dt) : stepHabit(run, monster, dt);
    const goal = own?.goal ?? (monster.prey ? null : nextPoint(paths, map, monster.x, monster.y));
    const goX = goal ? goal.x - monster.x : toX;
    const goY = goal ? goal.y - monster.y : toY;
    const far = Math.hypot(goX, goY) || 1;
    if (Math.abs(toX) > 2) monster.facing = Math.sign(own?.move?.x || toX);
    monster.pinned = Math.max(0, monster.pinned - dt);

    // Stand shoulder to shoulder with whoever it's after, never on top of them.
    const free = floats(monster); // out of a wall it comes all the way first
    const gap = free ? far : Math.hypot(toX, toY) - (monster.radius + prey.radius);
    // Ease off when the ones in front push back, or the crowd would squeeze tight.
    const blocked = -(monster.pushX * goX + monster.pushY * goY) / far;
    const effort = Math.min(Math.max(1 - blocked / EASE_OFF, 0), 1);
    const stride = monster.pinned > 0 ? 0 : Math.min(monster.speed * (own?.pace ?? 1) * dt * effort, Math.max(gap, 0));
    let moveX = own?.move ? own.move.x : (goX / far) * stride;
    let moveY = own?.move ? own.move.y : (goY / far) * stride;
    for (const body of free ? [] : solid) {
      const dx = body.x - monster.x;
      const dy = body.y - monster.y;
      const distance = Math.hypot(dx, dy);
      const over = monster.radius + body.radius - distance;
      if (over <= 0 || distance === 0) continue;
      moveX -= (dx / distance) * over;
      moveY -= (dy / distance) * over;
    }

    const push = Math.hypot(monster.pushX, monster.pushY);
    const limit = push > MOST_PUSH ? MOST_PUSH / push : 1;
    moveX += monster.pushX * limit + monster.knockX * dt;
    moveY += monster.pushY * limit + monster.knockY * dt;
    monster.knockX *= FADE;
    monster.knockY *= FADE;

    moveBody(map, monster, moveX, moveY, wallsFor(monster));
  }
  if (run.called.length > 0) run.monsters.push(...run.called.splice(0));
}

// Deals damage from something moving along (dirX, dirY). `look` says what it was, for the
// screen.
export function hurtMonster(run, monster, damage, knockback, dirX, dirY, look = 'knife') {
  const amount = monster.pinned > 0 ? Math.round(damage * (1 + run.stats.pinHurt)) : damage;
  monster.hp -= amount;
  monster.flash = FLASH_TIME;
  if (monster.pinned === 0) {
    monster.knockX += (dirX * knockback) / monster.weight;
    monster.knockY += (dirY * knockback) / monster.weight;
  }
  const { x, y } = monster;
  run.events.push({ type: 'hit', x, y, amount, look, dirX, dirY, body: monster });
  if (monster.hp > 0) return;
  run.kills++;
  run.events.push({ type: 'kill', x, y, look, dirX, dirY, body: monster });
  if (monster.boss) return beatBoss(run, monster);
  if (monster.elite) scatterGems(run, x, y, monster.xp, ELITE.gems);
  else dropGem(run, x, y, monster.xp);
  if (monster.xp > 0) dropGold(run, monster);
  lastBreath(run, monster);
}

// Holds a monster where it is, but not again right after. Elites pull loose in half the time, and
// nothing holds a boss.
export function pinMonster(run, monster, seconds) {
  if (monster.boss || run.time < monster.pinnedAt + seconds + KNIFE.pinAgain) return;
  monster.pinnedAt = run.time;
  monster.pinned = monster.elite ? seconds / 2 : seconds;
  monster.knockX = monster.knockY = 0;
  loseHabit(monster);
}

// Throws every monster this close away from a spot.
export function shoveMonsters(run, { x, y }, { reach, knockback }) {
  visitNear(run.crowd, x, y, reach, (monster) => {
    const far = Math.hypot(monster.x - x, monster.y - y) || 1;
    if (monster.hp <= 0 || far > reach) return;
    monster.knockX += ((monster.x - x) / far) * (knockback / monster.weight);
    monster.knockY += ((monster.y - y) / far) * (knockback / monster.weight);
  });
}
