// One trip into the abyss, from the way down to the end. The town works the same way, without
// anything that could hurt you. Nothing here knows about the page
// or the canvas: it gets a direction and what's on screen, and moves the game on
// by one step.

import { PLAYER } from '../data/player.js';
import { WIDEST } from '../data/monsters.js';
import { PETS } from '../data/pets.js';
import { STATS } from '../data/stats.js';
import { FIRST_WORN } from '../data/gear.js';
import { OXYGEN } from '../data/oxygen.js';
import { moveBody } from './move.js';
import { endSlide, paceHere, stepVents, strideOn } from './terrain.js';
import { stepBlasts, stepPuddles } from './blasts.js';
import { pushEdge, stepHop } from './hop.js';
import { cameraView } from './camera.js';
import { updatePaths } from './paths.js';
import { fileCrowd, visitNear } from './crowd.js';
import { shoveMonsters, stepMonsters } from './monsters.js';
import { hurtAround, stepProjectiles } from './weapons.js';
import { floats, harmOf, isHalfUnder } from './habits.js';
import { stepShots } from './shots.js';
import { createHand, stepHand } from './hand.js';
import { workOutStrength } from './strength.js';
import { stepSpawns } from './spawns.js';
import { stepPickups } from './pickups.js';
import { stepForage } from './forage.js';
import { enterFloor } from './floor.js';
import { placeAfterGuard } from './stages.js';
import { holdLadder, lookAround, openChests } from './explore.js';
import { openGates } from './gates.js';
import { holdDoor } from './doors.js';
import { companionsOf, createCompanion, hurtCompanion } from './companions.js';
import { bringPet, holdPets, stepPet } from './pets.js';

const PATHS_EVERY = 0.2; // seconds between updates of the direction map
const PATHS_FAR = 70; // squares walked. Monsters farther off than this don't matter
const TOUCH = 1.5; // how close counts as touching

// `floors` are entries from data/floors.js, each with its map read in. `start` is the name of the
// one you start on, or the first if it's left out. `changes` are what your gear does to your stats.
// `worn` is what you wear, as { slot: { id, level } or null } with at least a weapon. `oxygen` is how
// many seconds of it you bring, and the way down has used `ride` of them. `known` has the squares
// you saw and the hidden ladders you found on earlier trips, as { tiles, found }, by the place's
// key (keyOf in stages.js).
export function createRun(floors, rng, { changes = [], worn = FIRST_WORN, oxygen = OXYGEN.free, ride = 0, start = floors[0].name, known = {} } = {}) {
  const run = {
    floors,
    floor: null, // where you are: a floor, or a stage of one with everything about the floor. sim/floor.js fills in the rest of it
    map: null,
    rng,
    time: 0,
    oxygen: oxygen - ride, // seconds of it left
    tank: oxygen, // how much you brought
    over: null, // or why it ended, by its name in data/trips.js: 'home', 'died', 'air' or 'left'
    kills: 0,
    bag: {}, // what you've gathered and hunted, as { id: count }. See sim/bag.js
    known: { ...known }, // and what you see in this run, once you've been there
    visited: [], // the names of the floors you've been on in this run, in order
    beaten: [], // the bosses, by their id in data/bosses.js
    changes,
    worn,
    pet: null, // the one that is with you. The rest are in `wild`
    petRevived: 0, // times one has got back up
    stats: null, // worked out from the changes, in strength.js
    revived: 0, // times you've got back up
    opened: 0, // chests
    uncovered: 0, // squares of the map that you filled in
    freshAt: -Infinity, // when it last filled in
    eliteAt: null, // when the next elite arrives, in seconds into the run
    dropAt: 0, // when an ordinary monster can next drop something
    player: {
      x: 0, y: 0,
      fromX: 0, fromY: 0, // where you were one step ago, for smooth drawing
      radius: PLAYER.radius,
      feet: PLAYER.radius,
      hp: 0, // both filled in by workOutStrength
      maxHp: 0,
      safe: 0, // seconds left in which nothing can hurt you
      hitAt: -Infinity, // when you were last hurt
      guardAt: 0, // when your charm can next stop a hit
      facing: 1,
      moving: false,
      walked: 0, // how far in all, for its steps
      slide: { x: 0, y: 0 }, // how fast you're going, in game pixels a second. It only lags behind on ice
      cold: 0, // seconds left in which something slows you down, and how much
      coldPace: 1,
      push: 0, // seconds against the edge of raised ground
      hop: null, // on the way down from it or up: { fromX, fromY, toX, toY, age, time, climb }
    },
    hand: createHand(),
    events: [], // what happened in the last step, for the screen to show
  };
  workOutStrength(run);
  enterFloor(run, start, placeAfterGuard(floors.find(({ name }) => name === start)));
  if (run.stats.petFriend > 0) {
    run.pet = oldFriend(run);
    bringPet(run);
  }
  return run;
}

function oldFriend({ rng, stats, player }) {
  const kinds = Object.keys(PETS);
  const kind = kinds[Math.floor(rng() * kinds.length)];
  return createCompanion(kind, player.x, player.y, stats, { level: 1 + stats.petLevel, rng });
}

// The gauge is red.
export const isLow = (run) => run.oxygen <= OXYGEN.low;

// `direction` is where the player is steering. `screen` is how much of the floor
// fits on it, as { width, height } in game pixels.
export function stepRun(run, direction, screen, dt) {
  run.events.length = 0;
  if (run.over) return;
  run.time += dt;
  run.oxygen = Math.max(0, run.oxygen - dt);
  stepPlayer(run, direction, dt);
  recover(run, dt);
  const view = cameraView(run.map, run.player, screen);
  lookAround(run, view);

  run.pathsWait -= dt;
  if (run.pathsWait <= 0 && !run.player.hop) {
    updatePaths(run.paths, run.map, run.player.x, run.player.y, PATHS_FAR);
    run.pathsWait = PATHS_EVERY;
  }

  stepMonsters(run, view, dt);
  fileCrowd(run.crowd, run.monsters);
  stepPet(run, view, dt);
  stepHand(run, dt);
  touchPlayer(run);
  touchCompanions(run);
  stepShots(run, dt, hurtByShot);
  stepVents(run, dt);
  stepPuddles(run, dt, hurtByShot);
  stepBlasts(run, dt, hurtByShot, hurtAround);
  stepProjectiles(run, dt);
  stepForage(run, dt);
  stepSpawns(run, view, run.rng, dt);

  // Before the chests, so a chest can't bring you back.
  if (run.player.hp <= 0 && !getBackUp(run)) return end(run, 'died');
  openChests(run);
  openGates(run);
  stepPickups(run, dt);
  holdPets(run, dt);
  if (run.oxygen === 0) return end(run, 'air');
  const door = holdDoor(run, dt);
  if (door?.to === 'home') return end(run, 'home');
  if (door) run.events.push({ type: 'door', to: door.to });
  const ladder = holdLadder(run, dt);
  if (ladder) {
    enterFloor(run, ladder.to, ladder.stage);
    lookAround(run, cameraView(run.map, run.player, screen));
    run.events.push({ type: 'floor' });
  }
}

function recover({ time, player, stats }, dt) {
  if (stats.rest === 0 || player.hp <= 0 || time - player.hitAt < PLAYER.restAfter) return;
  player.hp = Math.min(player.maxHp, player.hp + player.maxHp * stats.rest * dt);
}

function getBackUp(run) {
  const { player, stats } = run;
  if (run.revived >= stats.revives) return false;
  run.revived++;
  player.hp = Math.ceil(player.maxHp / 2);
  player.safe = PLAYER.safeAfterRevive;
  run.events.push({ type: 'revive' });
  return true;
}

// You end it yourself, from the pause menu.
export function leaveRun(run) {
  run.events.length = 0;
  end(run, 'left');
}

function end(run, reason) {
  run.over = reason;
  run.events.push({ type: 'over' });
}

// How fast you walk right now.
export function paceOf(run) {
  const { time, stats, player, freshAt } = run;
  const fresh = time - freshAt < PLAYER.freshFor ? stats.fresh : 0;
  const slip = time - player.hitAt < stats.safeTime ? stats.slip : 0;
  const cold = player.cold > 0 ? player.coldPace : 1;
  return stats.speed * (1 + fresh + slip) * paceHere(run) * cold;
}

function stepPlayer(run, direction, dt) {
  const { player } = run;
  player.fromX = player.x;
  player.fromY = player.y;
  player.safe = Math.max(0, player.safe - dt);
  player.cold = Math.max(0, player.cold - dt);
  player.moving = direction.x !== 0 || direction.y !== 0;
  if (direction.x !== 0) player.facing = Math.sign(direction.x);
  if (player.hop) return stepHop(run.map, player, dt);
  const stride = strideOn(run, direction, paceOf(run), dt);
  moveBody(run.map, player, stride.x, stride.y);
  endSlide(run, dt);
  player.walked += Math.hypot(player.x - player.fromX, player.y - player.fromY);
  pushEdge(run.map, player, direction.x, direction.y, dt, run.stats.climb > 0);
}

// Which of the monsters touching you or someone with you hurts most, and how much. Only one of
// them can hurt a body at a time, and then it's safe for a moment. That keeps a crowd dangerous without killing
// you at once.
function worstTouch(run, body, armor) {
  if (body.safe > 0) return null;
  let by = null;
  visitNear(run.crowd, body.x, body.y, body.radius + WIDEST + TOUCH, (monster) => {
    if (monster.hp <= 0 || floats(monster) || isHalfUnder(monster)) return;
    const reach = body.radius + monster.radius + TOUCH;
    if (Math.hypot(monster.x - body.x, monster.y - body.y) > reach) return;
    if (!by || harmOf(monster) > harmOf(by)) by = monster;
  });
  return by && { by, amount: Math.max(1, harmOf(by) - armor) };
}

function touchCompanions(run) {
  for (const body of companionsOf(run)) {
    const worst = worstTouch(run, body, body.now.armor);
    if (worst) hurtCompanion(run, body, worst.amount, worst.by);
  }
}

function touchPlayer(run) {
  const worst = worstTouch(run, run.player, run.stats.armor);
  if (worst) hurtPlayer(run, worst);
}

// A shot or a blast. True if it landed: it goes past whoever is safe.
function hurtByShot(run, body, { damage }) {
  if (body.safe > 0) return false;
  const armor = body === run.player ? run.stats.armor : body.now.armor;
  const amount = Math.max(1, damage - armor);
  if (body === run.player) hurtPlayer(run, { amount });
  else hurtCompanion(run, body, amount);
  return true;
}

// `by` is the monster that did it, if it's right next to you.
function hurtPlayer(run, worst) {
  const { player } = run;
  const { x, y } = player;
  if (run.stats.guard > 0 && run.time >= player.guardAt) {
    player.guardAt = run.time + PLAYER.guard / run.stats.guard;
    player.safe = STATS.safeTime;
    run.events.push({ type: 'guard', x, y });
    return;
  }
  player.hp = Math.max(0, player.hp - worst.amount);
  player.safe = run.stats.safeTime;
  player.hitAt = run.time;
  run.events.push({ type: 'hurt', x, y, ...worst });
  if (run.stats.shove === 0) return;
  shoveMonsters(run, player, PLAYER.shove);
  run.events.push({ type: 'burst', x, y, size: PLAYER.shove.reach });
}
