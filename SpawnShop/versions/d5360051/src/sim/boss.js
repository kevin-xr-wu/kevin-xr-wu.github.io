// The bosses. One waits until you come close, then does its moves one after the other. All of its
// numbers are in data/bosses.js. Between two moves it walks up to you like any other monster.

import { ANGRY_AT, BOSSES, SPOILS } from '../data/bosses.js';
import { GOLD } from '../data/gold.js';
import { MORE_TIME } from '../data/run.js';
import { STAY, WAYS, aimAt, startStage } from './habits.js';
import { markBlast } from './blasts.js';
import { spit } from './shots.js';
import { TILE, isSolid } from './map.js';
import { createMonster, hurtMonster } from './monsters.js';
import { scatterCoins, scatterGems } from './pickups.js';

export function createBoss(kind, { x, y }, rng, strength) {
  const monster = createMonster(kind, x, y, rng, { strength });
  monster.boss = {
    about: BOSSES[kind],
    awake: false,
    angry: false,
    turn: 0, // which of its moves comes next
    again: 0, // how many more times it does the one it's in
    wait: 0, // seconds until its next move
  };
  return monster;
}

// The same as stepHabit, for a boss.
export function stepBoss(run, monster, dt) {
  const { boss } = monster;
  const { about } = boss;
  if (!boss.awake) {
    const far = Math.hypot(run.player.x - monster.x, run.player.y - monster.y);
    if (far > about.wakes && monster.hp === monster.fullHp) return STAY;
    boss.awake = true;
    boss.wait = about.rest;
    run.events.push({ type: 'wake', x: monster.x, y: monster.y, kind: monster.kind });
  }
  if (!boss.angry && monster.hp <= monster.fullHp * ANGRY_AT) {
    boss.angry = true;
    run.events.push({ type: 'angry', x: monster.x, y: monster.y, kind: monster.kind });
  }
  if (monster.habit) {
    const { habit } = monster;
    habit.age += dt;
    const own = MOVES[habit.about.way](run, monster, habit, dt);
    if (habit.stage !== null) return own;
    // It's done with this move.
    monster.habit = null;
    if (boss.again > 0) {
      boss.again--;
      startMove(monster, habit.about);
      return STAY;
    }
    boss.wait = boss.angry ? about.angry.rest : about.rest;
  }
  boss.wait -= dt;
  if (boss.wait > 0) return null;
  const { angry, ...plain } = about.moves[boss.turn];
  boss.turn = (boss.turn + 1) % about.moves.length;
  const move = boss.angry ? { ...plain, ...angry } : plain;
  boss.again = move.again ?? 0;
  startMove(monster, move);
  return STAY;
}

const FIRST = { charge: 'aim', leap: 'crouch' }; // the stage a move starts with. The others `raise` something

// In the same shape as the habit of an ordinary monster, so it's drawn the same way.
function startMove(monster, about) {
  monster.habit = { about, stage: FIRST[about.way] ?? 'raise', age: 0, wait: 0, dirX: 0, dirY: 0, left: 0, x: monster.x, y: monster.y, mark: null, done: 0 };
}

const preyOf = ({ player }, monster) => monster.prey ?? player;

// It struck, and stands there for a moment.
function recover(habit) {
  if (habit.stage === 'strike' && habit.age >= habit.about.recover) startStage(habit, null);
  return STAY;
}

function strike(habit) {
  startStage(habit, habit.about.recover ? 'strike' : null);
  return STAY;
}

function mark(run, monster, { x, y }, { area, damage, look }, wait) {
  markBlast(run, { x, y, area, wait, damage: Math.round(monster.damage * damage), by: monster, look });
}

const MOVES = {
  // These two are the goat's and the toad's.
  charge(run, monster, habit, dt) {
    if (!monster.prey && habit.stage === 'aim') monster.prey = run.player;
    return WAYS.charge(run, monster, habit, dt);
  },
  leap(run, monster, habit, dt) {
    if (!monster.prey && habit.stage === 'crouch') monster.prey = run.player;
    return WAYS.leap(run, monster, habit, dt);
  },

  slam(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    if (habit.done === 0) {
      habit.done = 1;
      mark(run, monster, monster, about, about.windUp);
    }
    return habit.age < about.windUp ? STAY : strike(habit);
  },

  roots(run, monster, habit) {
    const { about } = habit;
    const { windUp, every, count, wait } = about;
    if (habit.done < count && habit.age >= windUp + habit.done * every) {
      habit.done++;
      mark(run, monster, preyOf(run, monster), about, wait);
    }
    if (habit.done >= count) startStage(habit, null);
    return STAY;
  },

  call(run, monster, habit) {
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, kind, count, most, away } = habit.about;
    if (habit.age < windUp) return STAY;
    const room = Math.max(0, most + 1 - run.monsters.length);
    for (let i = 0; i < Math.min(count, room); i++) {
      const angle = run.rng() * Math.PI * 2;
      const [x, y] = [monster.x + Math.cos(angle) * away, monster.y + Math.sin(angle) * away];
      if (isSolid(run.map, Math.floor(x / TILE), Math.floor(y / TILE))) continue;
      run.called.push(createMonster(kind, x, y, run.rng, { strength: run.floor.strength }));
      run.events.push({ type: 'called', x, y });
    }
    return strike(habit);
  },

  volley(run, monster, habit) {
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, count, spread, around, shot } = habit.about;
    aimAt(monster, habit, preyOf(run, monster));
    if (habit.age < windUp) return STAY;
    const middle = Math.atan2(habit.dirY, habit.dirX);
    for (let i = 0; i < count; i++) {
      const angle = around ? middle + (i / count) * Math.PI * 2 : middle + (i - (count - 1) / 2) * spread;
      spit(run, monster, { dirX: Math.cos(angle), dirY: Math.sin(angle) }, shot);
    }
    return strike(habit);
  },

  march(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, rows, spread, count, apart, wait, every } = about;
    aimAt(monster, habit, preyOf(run, monster));
    if (habit.age < windUp) return STAY;
    const middle = Math.atan2(habit.dirY, habit.dirX);
    for (let row = 0; row < rows; row++) {
      const angle = middle + (row - (rows - 1) / 2) * spread;
      for (let i = 1; i <= count; i++) {
        const spot = { x: monster.x + Math.cos(angle) * apart * i, y: monster.y + Math.sin(angle) * apart * i };
        if (isSolid(run.map, Math.floor(spot.x / TILE), Math.floor(spot.y / TILE))) break;
        mark(run, monster, spot, about, wait + i * every);
      }
    }
    return strike(habit);
  },
};

// Whatever it called falls with it, there is more time on the clock, and the ways on are open.
export function beatBoss(run, boss) {
  const { x, y, kind, xp } = boss;
  run.boss = null;
  run.beaten.push(kind);
  run.shots = [];
  for (const one of run.monsters) if (one !== boss && one.hp > 0) hurtMonster(run, one, one.hp, 60, Math.sign(one.x - x) || 1, 0);
  scatterGems(run, x, y, xp, SPOILS.gems);
  scatterCoins(run, x, y, GOLD.coin * run.floor.strength.gold, Math.round(SPOILS.coins * run.stats.spoils));
  run.limit += MORE_TIME.boss;
  run.ladders = run.shut.map((ladder) => ({ ...ladder, found: true }));
  run.shut = [];
  run.seen.changes++;
  run.events.push({ type: 'beaten', x, y, kind });
}
