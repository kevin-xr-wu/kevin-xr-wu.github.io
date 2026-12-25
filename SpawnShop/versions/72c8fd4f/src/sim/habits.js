// What some monsters do besides walking up to you. data/monsters.js says which ones, and has
// all the numbers. Each way of acting is used by one kind so far, but any kind can have any.

import { HABITS } from '../data/monsters.js';
import { TILE, isEdge, isHigh, isSolid, lineIsClear } from './map.js';
import { partOfLight } from './explore.js';
import { moveBody } from './move.js';
import { spit } from './shots.js';

// Null for the ones that only walk.
export function createHabit(kind, rng) {
  const about = HABITS[kind];
  if (!about) return null;
  return {
    about,
    stage: null, // what it's in the middle of. Null when it walks like any other
    age: 0, // seconds in that stage
    wait: about.every ? rng() * about.every * 0.5 : 0, // before it can attack again
    dirX: 0, dirY: 0, // where it aims
    left: 0, // how far it still has to run
    x: 0, y: 0, // where it was one step ago in a charge
    look: 0, // steps until it checks the walls again
    high: null, // whether the ground it was last on is raised
  };
}

const start = (habit, stage) => Object.assign(habit, { stage, age: 0 });

// A knife through its foot ends whatever it was doing.
export function loseHabit({ habit }) {
  if (habit?.stage && habit.about.every) rest(habit);
}

function rest(habit) {
  start(habit, null);
  habit.wait = habit.about.every;
}

// It's inside a wall: nothing gets in its way, and it can't touch anyone.
export const floats = ({ habit }) => habit?.stage === 'wall';

// How much touching it hurts right now.
export function harmOf({ damage, habit }) {
  return habit?.stage === 'charge' ? Math.round(damage * habit.about.damage) : damage;
}

// Call it once a step, before it moves. It gives back what is different about this step:
//   move  where it goes, in game pixels, instead of walking
//   pace  how fast it walks, next to its speed
//   goal  where it walks to, whatever is in the way
// or null if it walks like any other.
export function stepHabit(run, monster, dt) {
  const { habit } = monster;
  if (!habit) return null;
  habit.age += dt;
  habit.wait = Math.max(0, habit.wait - dt);
  if (monster.pinned > 0 && habit.about.every) return null;
  return WAYS[habit.about.way](run, monster, habit, dt);
}

const STAY = { move: { x: 0, y: 0 } };

function aimAt(monster, habit, { x, y }) {
  const far = Math.hypot(x - monster.x, y - monster.y) || 1;
  habit.dirX = (x - monster.x) / far;
  habit.dirY = (y - monster.y) / far;
  return far;
}

// Only a few start at the same moment, so a crowd of them can still be dodged.
function takeTurn(run, { about, wait }) {
  if (wait > 0 || run.time < (run.habitAt[about.way] ?? 0)) return false;
  run.habitAt[about.way] = run.time + about.between;
  return true;
}

const WAYS = {
  spit(run, monster, habit) {
    const { prey } = monster;
    const { range, keep, near, windUp, shot } = habit.about;
    if (habit.stage === 'rear') {
      if (prey) aimAt(monster, habit, prey);
      if (habit.age < windUp) return STAY;
      spit(run, monster, habit, shot);
      rest(habit);
      return STAY;
    }
    if (!prey) return null;
    const far = aimAt(monster, habit, prey);
    if (far > near && far < range && takeTurn(run, habit)) {
      start(habit, 'rear');
      return STAY;
    }
    return far > near && far < keep ? STAY : null;
  },

  charge(run, monster, habit, dt) {
    const { prey } = monster;
    const { range, from, aim, hold, speed, past, daze } = habit.about;
    if (habit.stage === 'aim') {
      if (!prey) {
        rest(habit);
        return null;
      }
      habit.left = aimAt(monster, habit, prey) + past;
      if (habit.age >= aim) start(habit, 'hold');
      return STAY;
    }
    if (habit.stage === 'hold') {
      if (habit.age >= hold) start(habit, 'charge');
      return STAY;
    }
    if (habit.stage === 'charge') {
      // It stops at a wall, or at whoever it ran into. That one is hurt by now.
      const stride = Math.min(speed * dt, habit.left);
      const went = (monster.x - habit.x) * habit.dirX + (monster.y - habit.y) * habit.dirY;
      const stopped = habit.age > dt * 1.5 && went < speed * dt * 0.5;
      if (habit.left <= 0 || stopped) {
        start(habit, 'daze');
        return STAY;
      }
      habit.left -= stride;
      habit.x = monster.x;
      habit.y = monster.y;
      return { move: { x: habit.dirX * stride, y: habit.dirY * stride } };
    }
    if (habit.stage === 'daze') {
      if (habit.age >= daze) rest(habit);
      return STAY;
    }
    if (!prey) return null;
    const far = Math.hypot(prey.x - monster.x, prey.y - monster.y);
    if (far < from || far > range || !takeTurn(run, habit)) return null;
    habit.left = aimAt(monster, habit, prey) + past;
    start(habit, 'aim');
    return STAY;
  },

  // Only where it's dark. Anywhere else it's an ordinary fast one.
  stalk(run, monster, habit) {
    if (!run.floor.light) return null;
    const { ring, lit, lost, pack, patience, hurry, rush } = habit.about;
    const out = partOfLight(run, monster, run.player);
    if (habit.stage === 'rush') {
      if (habit.age >= rush) start(habit, 'hunt');
      return { pace: hurry };
    }
    if (habit.stage === 'hunt') {
      if (out > lost) start(habit, null);
      return null;
    }
    if (out > ring) return null; // it still has to get there, or you moved on
    if (habit.stage !== 'wait') start(habit, 'wait');
    if (out < lit || run.waiting >= pack || habit.age >= patience) {
      start(habit, 'rush');
      return { pace: hurry };
    }
    return STAY;
  },

  haunt(run, monster, habit) {
    const { map, player } = run;
    const { slow, near } = habit.about;
    const [tx, ty] = [Math.floor(monster.x / TILE), Math.floor(monster.y / TILE)];
    if (isSolid(map, tx, ty)) {
      if (habit.stage !== 'wall') start(habit, 'wall');
      return { pace: slow, goal: besideYou(map, player, monster) };
    }
    habit.high = isHigh(map, tx, ty);
    if (habit.stage === 'wall') {
      start(habit, null); // it's out, so walls are walls again
      moveBody(map, monster, 0, 0); // with all of its body
    }
    if (--habit.look < 0) {
      habit.look = LOOK_EVERY;
      const far = Math.hypot(player.x - monster.x, player.y - monster.y) - monster.radius - player.radius;
      const through = !monster.prey && far > near && lineIsClear(map, monster.x, monster.y, player.x, player.y, cliffsFor(habit));
      if (through !== (habit.stage === 'drift')) start(habit, through ? 'drift' : null);
    }
    return habit.stage === 'drift' ? { goal: player } : null;
  },
};

const LOOK_EVERY = 8; // steps

// You may be standing right where it would come out of the wall, so it comes out next to you.
function besideYou(map, player, monster) {
  const [dx, dy] = [player.x - monster.x, player.y - monster.y];
  const far = Math.hypot(dx, dy) || 1;
  const apart = player.radius + monster.radius;
  if (far > apart * 3) return player;
  const spots = [1, -1].map((side) => ({ x: player.x - (dy / far) * apart * side, y: player.y + (dx / far) * apart * side }));
  return spots.find(({ x, y }) => !isSolid(map, Math.floor(x / TILE), Math.floor(y / TILE))) ?? player;
}

// What stops one that goes through walls: cliffs, and ground that isn't as high as where it
// came from, because raised ground can also end at a wall.
function cliffsFor(habit) {
  habit.cliffs ??= (map, tx, ty) =>
    tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows ||
    isEdge(map, tx, ty) || (!isSolid(map, tx, ty) && isHigh(map, tx, ty) !== habit.high);
  return habit.cliffs;
}

export function wallsFor({ habit }) {
  return habit?.stage === 'wall' || habit?.stage === 'drift' ? cliffsFor(habit) : isSolid;
}
