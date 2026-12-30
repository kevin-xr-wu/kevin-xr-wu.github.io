// The bosses. One waits until you come close, then does its moves one after the other. All of its
// numbers are in data/bosses.js. Between two moves it walks up to you like any other monster.

import { ANGRY_AT, BOSSES } from '../data/bosses.js';
import { STAY, WAYS, aimAt, startStage } from './habits.js';
import { markBlast } from './blasts.js';
import { companionsOf } from './companions.js';
import { scatter, spit } from './shots.js';
import { moveBody } from './move.js';
import { TILE, isSolid } from './map.js';
import { createMonster, hurtMonster } from './monsters.js';
import { dropFromBoss } from './drops.js';

export function createBoss(kind, { x, y }, rng, strength) {
  const monster = createMonster(kind, x, y, rng, { strength });
  monster.boss = {
    about: BOSSES[kind],
    awake: false,
    angry: false,
    turn: 0, // which of its moves comes next
    again: 0, // how many more times it does the one it's in
    side: 1, // where its next sweep starts, or how its next spiral turns: 1 is to its right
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

const FIRST = { charge: 'aim', reel: 'aim', leap: 'crouch', burrow: 'sink', climb: 'sink' }; // the stage a move starts with. The others `raise` something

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

const isAtWall = (run, monster, way) => clearFor(run, monster, way, monster.radius + TILE) < monster.radius + TILE;

function mark(run, monster, { x, y }, { area, damage, look, leaves, sharp = 0, burst }, wait, from, air) {
  const own = (times) => Math.round(monster.damage * times);
  markBlast(run, { x, y, area, wait, damage: own(damage), by: monster, look, leaves, sharp: own(sharp), burst, from, air });
}

const isWallAt = ({ map }, { x, y }) => isSolid(map, Math.floor(x / TILE), Math.floor(y / TILE));

// A spot near someone, but not too near.
function around({ rng }, { x, y }, scatter) {
  const [angle, far] = [rng() * Math.PI * 2, scatter * (0.4 + 0.6 * rng())];
  return { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far };
}

// How far it can throw something straight ahead before there's a wall.
function clearFor(run, { x, y }, { dirX, dirY }, long) {
  for (let far = TILE / 2; far < long; far += TILE / 2) if (isWallAt(run, { x: x + dirX * far, y: y + dirY * far })) return far;
  return long;
}

function isOnLine({ x, y }, { dirX, dirY, left }, body, area) {
  const [dx, dy] = [body.x - x, body.y - y];
  const along = dx * dirX + dy * dirY;
  return along > 0 && along <= left + body.radius && Math.abs(dy * dirX - dx * dirY) <= area + body.radius;
}

const TRIES = 12;

// An angle that leads away from (x, y) past nothing solid, and not towards the boss.
function wayOut(run, monster, { x, y }, far) {
  const boss = Math.atan2(monster.y - y, monster.x - x);
  let angle;
  for (let i = 0; i < TRIES; i++) {
    angle = run.rng() * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    if (Math.cos(angle - boss) > 0.4) continue;
    if (![0.25, 0.5, 0.75, 1].some((part) => isWallAt(run, { x: x + cos * far * part, y: y + sin * far * part }))) break;
  }
  return angle;
}

// Turns towards someone, by `most` at once.
function turnTo(monster, habit, { x, y }, most) {
  const now = Math.atan2(habit.dirY, habit.dirX);
  const to = Math.atan2(y - monster.y, x - monster.x);
  const off = Math.atan2(Math.sin(to - now), Math.cos(to - now)); // the short way round
  const angle = now + Math.sign(off) * Math.min(Math.abs(off), most);
  Object.assign(habit, { dirX: Math.cos(angle), dirY: Math.sin(angle) });
}

// Spots that the heat leaves out: on open ground that you can walk straight to, not where you
// are already, not under its feet, and not where something burns.
function holesNear(run, monster, prey, { area, holes, hole, scatter }) {
  const spots = [];
  for (let i = 0; i < TRIES * holes && spots.length < holes; i++) {
    const spot = around(run, prey, scatter);
    const far = Math.hypot(spot.x - monster.x, spot.y - monster.y);
    const away = Math.hypot(spot.x - prey.x, spot.y - prey.y);
    if (far > area || far < monster.radius + hole) continue;
    if (away < hole * 1.5 || spots.some(({ x, y }) => Math.hypot(spot.x - x, spot.y - y) < hole * 2.5)) continue;
    if (run.puddles.some(({ x, y, area: wide, damage }) => damage > 0 && Math.hypot(spot.x - x, spot.y - y) < wide + hole / 2)) continue;
    const way = { dirX: (spot.x - prey.x) / away, dirY: (spot.y - prey.y) / away };
    if (isWallAt(run, spot) || clearFor(run, prey, way, away) < away) continue;
    spots.push(spot);
  }
  return spots.length > 0 ? spots : [{ x: prey.x, y: prey.y }];
}

const MOVES = {
  // These two are the goat's and the toad's. But one that `slides` can't stop on the ice before it's at
  // a wall, and then pieces of that fly back at you.
  charge(run, monster, habit, dt) {
    const { slides, crash } = habit.about;
    if (!monster.prey && habit.stage === 'aim') monster.prey = run.player;
    const aims = habit.stage === 'aim';
    const own = WAYS.charge(run, monster, habit, dt);
    if (slides && aims) habit.left = clearFor(run, monster, habit, slides) + monster.radius;
    if (crash && habit.stage === 'daze' && habit.done === 0) {
      habit.done = 1;
      if (isAtWall(run, monster, habit)) {
        run.events.push({ type: 'crash', x: monster.x, y: monster.y });
        scatter(run, monster, crash, monster, { dirX: -habit.dirX, dirY: -habit.dirY });
      }
    }
    return own;
  },
  leap(run, monster, habit, dt) {
    if (!monster.prey && habit.stage === 'crouch') monster.prey = run.player;
    return WAYS.leap(run, monster, habit, dt);
  },

  // It's gone as soon as it's under the ground, and back when it comes up: see isUnder in habits.js.
  burrow(run, monster, habit, dt) {
    const { about } = habit;
    const { sink, speed, under, rise } = about;
    if (habit.stage === 'strike') return recover(habit);
    if (habit.stage === 'sink') {
      if (habit.age >= sink) startStage(habit, 'under');
      return STAY;
    }
    if (habit.stage === 'rise') return habit.age < rise ? STAY : strike(habit);
    if (habit.age >= under) {
      startStage(habit, 'rise');
      mark(run, monster, monster, about, rise);
      return STAY;
    }
    const stride = Math.min(speed * dt, aimAt(monster, habit, preyOf(run, monster)));
    return { move: { x: habit.dirX * stride, y: habit.dirY * stride } };
  },

  // Its eggs fall straight down, near you.
  climb(run, monster, habit, dt) {
    const { eggs } = habit.about;
    if (habit.stage === 'under' && habit.done < eggs.count && habit.age >= (habit.done + 0.5) * eggs.every) {
      habit.done++;
      const spot = around(run, preyOf(run, monster), eggs.scatter);
      if (!isWallAt(run, spot)) mark(run, monster, spot, eggs, eggs.air + eggs.grows, spot, eggs.air);
    }
    return MOVES.burrow(run, monster, habit, dt);
  },

  // `habit.left` is how long the thread is, and `habit.caught` who hangs on it.
  reel(run, monster, habit, dt) {
    const { about } = habit;
    const { aim, hold, long, area, pulls, holds, near } = about;
    if (habit.stage === 'strike') return recover(habit);
    if (habit.stage === 'aim') {
      aimAt(monster, habit, preyOf(run, monster));
      habit.left = clearFor(run, monster, habit, long);
      if (habit.age >= aim) startStage(habit, 'hold');
      return STAY;
    }
    if (habit.stage === 'hold') {
      if (habit.age < hold) return STAY;
      habit.caught = [run.player, ...companionsOf(run)].find((body) => body.safe <= 0 && isOnLine(monster, habit, body, area));
      if (!habit.caught) return strike(habit);
      mark(run, monster, habit.caught, about, 0);
      startStage(habit, 'reel');
      return STAY;
    }
    const { caught } = habit;
    const far = aimAt(monster, habit, caught);
    habit.left = far;
    if (habit.age >= holds || far <= near || caught.hp <= 0) return strike(habit);
    const stride = Math.min(pulls * dt, far - near);
    moveBody(run.map, caught, -habit.dirX * stride, -habit.dirY * stride);
    return STAY;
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
      if (isWallAt(run, { x, y })) continue;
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
    const { windUp, rows, spread, first = 1, count, apart, wait, every } = about;
    aimAt(monster, habit, preyOf(run, monster));
    if (habit.age < windUp) return STAY;
    const middle = Math.atan2(habit.dirY, habit.dirX);
    for (let row = 0; row < rows; row++) {
      const angle = middle + (row - (rows - 1) / 2) * spread;
      for (let i = 1; i <= count; i++) {
        const far = apart * (first + i - 1);
        const spot = { x: monster.x + Math.cos(angle) * far, y: monster.y + Math.sin(angle) * far };
        if (isWallAt(run, spot)) break;
        mark(run, monster, spot, about, wait + i * every);
      }
    }
    return strike(habit);
  },

  // Each crack runs on by one spot after the other and bends as it goes. The one in the middle finds
  // its way to where you were when it began. `habit.tips` is how far they have come.
  crack(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, cracks, spread, first, count, apart, every, bends, wait } = about;
    if (habit.done === 0) {
      aimAt(monster, habit, preyOf(run, monster));
      if (habit.age < windUp) return STAY;
      const middle = Math.atan2(habit.dirY, habit.dirX);
      habit.tips = Array.from({ length: cracks }, (_, i) => ({ x: monster.x, y: monster.y, way: middle + (i - (cracks - 1) / 2) * spread, bend: 0, ends: false }));
    }
    while (habit.done < count && habit.age >= windUp + habit.done * every) {
      const far = habit.done++ === 0 ? first : apart;
      for (const tip of habit.tips) {
        if (tip.ends) continue;
        // It bends to one side and then back, or it would soon run in a circle.
        tip.bend = tip.bend === 0 ? (run.rng() - 0.5) * 2 * bends : -tip.bend * run.rng();
        const spot = { x: tip.x + Math.cos(tip.way + tip.bend) * far, y: tip.y + Math.sin(tip.way + tip.bend) * far };
        tip.ends = isWallAt(run, spot);
        if (tip.ends) continue;
        mark(run, monster, spot, about, wait, { x: tip.x, y: tip.y });
        Object.assign(tip, spot);
      }
    }
    return habit.done < count ? STAY : strike(habit);
  },

  // The next one comes from the other side.
  sweep(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, arc, takes, rows, apart, area } = about;
    if (habit.done === 0) {
      habit.done = 1;
      const { boss } = monster;
      aimAt(monster, habit, preyOf(run, monster));
      const from = Math.atan2(habit.dirY, habit.dirX) - (boss.side * arc) / 2;
      for (let row = 1; row <= rows; row++) {
        const steps = Math.ceil((arc * apart * row) / (area * 1.5)); // close enough that nobody fits between two of them
        for (let i = 0; i <= steps; i++) {
          const angle = from + (i / steps) * arc * boss.side;
          const spot = { x: monster.x + Math.cos(angle) * apart * row, y: monster.y + Math.sin(angle) * apart * row };
          if (!isWallAt(run, spot)) mark(run, monster, spot, about, windUp + (i / steps) * takes);
        }
      }
      boss.side = -boss.side;
    }
    return habit.age < windUp + takes ? STAY : strike(habit);
  },

  // It starts at your side and turns away from you, so you have time to go round with it. The next one
  // turns the other way.
  spiral(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, count, every, step, arms, shot } = about;
    const { boss } = monster;
    if (habit.done === 0) aimAt(monster, habit, preyOf(run, monster));
    while (habit.done < count && habit.age >= windUp + habit.done * every) {
      const angle = Math.atan2(habit.dirY, habit.dirX) + boss.side * step * (habit.done + 1);
      for (let arm = 0; arm < arms; arm++) {
        const turned = angle + (arm / arms) * Math.PI * 2;
        spit(run, monster, { dirX: Math.cos(turned), dirY: Math.sin(turned) }, shot);
      }
      habit.done++;
    }
    if (habit.done < count) return STAY;
    boss.side = -boss.side;
    return strike(habit);
  },

  // The first one comes down where you are, and the others around you. What `grows` stands there for
  // that long before it goes off.
  lob(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, count, every, scatter, air, grows = 0 } = about;
    const prey = preyOf(run, monster);
    aimAt(monster, habit, prey);
    if (habit.done < count && habit.age >= windUp + habit.done * every) {
      const spot = habit.done === 0 ? { x: prey.x, y: prey.y } : around(run, prey, scatter);
      habit.done++;
      if (!isWallAt(run, spot)) mark(run, monster, spot, about, air + grows, { x: monster.x, y: monster.y }, air);
    }
    return habit.done < count ? STAY : strike(habit);
  },

  // It turns after you all the time, but slower than you can walk around it. If it `pushes`, whoever is
  // in it is driven away, that fast.
  breathe(run, monster, habit, dt) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, lasts, every, arc, turn, shot, pushes = 0 } = about;
    if (habit.age < windUp) {
      aimAt(monster, habit, preyOf(run, monster));
      return STAY;
    }
    turnTo(monster, habit, preyOf(run, monster), turn * dt);
    if (pushes > 0) {
      for (const body of [run.player, ...companionsOf(run)]) {
        const [dx, dy] = [body.x - monster.x, body.y - monster.y];
        const far = Math.hypot(dx, dy) || 1;
        if (far > shot.speed * shot.life || (dx * habit.dirX + dy * habit.dirY) / far < Math.cos(arc / 2)) continue;
        moveBody(run.map, body, (dx / far) * pushes * dt, (dy / far) * pushes * dt);
      }
    }
    const middle = Math.atan2(habit.dirY, habit.dirX);
    while (habit.done * every < Math.min(lasts, habit.age - windUp)) {
      habit.done++;
      const angle = middle + (run.rng() - 0.5) * arc;
      spit(run, monster, { dirX: Math.cos(angle), dirY: Math.sin(angle) }, shot);
    }
    return habit.age < windUp + lasts ? STAY : strike(habit);
  },

  // One of the holes is always close enough to walk to.
  heat(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, area, holes, hole, scatter } = about;
    if (habit.done === 0) {
      habit.done = 1;
      const spots = holesNear(run, monster, preyOf(run, monster), { area: area - hole, holes, hole, scatter });
      markBlast(run, { x: monster.x, y: monster.y, area, wait: windUp, damage: Math.round(monster.damage * about.damage), by: monster, look: about.look, holes: spots, hole });
    }
    return habit.age < windUp ? STAY : strike(habit);
  },

  // The rings go off from the outside in, and the spot in the middle last. The way out is a straight
  // lane, so whoever is in it is safe from all of them.
  close(run, monster, habit) {
    const { about } = habit;
    if (habit.stage === 'strike') return recover(habit);
    const { windUp, rows, apart, every, gap, area } = about;
    if (habit.done === 0) {
      habit.done = 1;
      const { x, y } = preyOf(run, monster);
      const out = wayOut(run, monster, { x, y }, apart * rows + area);
      for (let row = rows; row > 0; row--) {
        const far = row * apart;
        const shut = Math.PI * 2 - (gap + area * 2) / far; // how much of the circle isn't the lane
        const steps = Math.ceil((shut * far) / (area * 1.5));
        for (let i = 0; i <= steps; i++) {
          const angle = out + Math.PI + (i / steps - 0.5) * shut;
          const spot = { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far };
          if (!isWallAt(run, spot)) mark(run, monster, spot, about, windUp + (rows - row) * every);
        }
      }
      mark(run, monster, { x, y }, about, windUp + rows * every);
    }
    return habit.age < windUp + rows * every ? STAY : strike(habit);
  },
};

// Whatever it called falls with it, and the ways on are open.
export function beatBoss(run, boss) {
  const { x, y, kind } = boss;
  run.boss = null;
  run.beaten.push(kind);
  run.shots = [];
  run.puddles = [];
  for (const one of run.monsters) if (one !== boss && one.hp > 0) hurtMonster(run, one, one.hp, 60, Math.sign(one.x - x) || 1, 0);
  dropFromBoss(run, boss);
  run.ladders = run.shut.map((ladder) => ({ ...ladder, found: true }));
  run.shut = [];
  run.seen.changes++;
  run.events.push({ type: 'beaten', x, y, kind });
}
