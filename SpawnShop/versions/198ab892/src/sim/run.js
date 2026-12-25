// One run, from the start to the end screen. Nothing here knows about the page
// or the canvas: it gets a direction and what's on screen, and moves the game on
// by one step.

import { PLAYER } from '../data/player.js';
import { WIDEST } from '../data/monsters.js';
import { PETS } from '../data/pets.js';
import { STATS } from '../data/stats.js';
import { moveBody } from './move.js';
import { cameraView } from './camera.js';
import { updatePaths } from './paths.js';
import { fileCrowd, visitNear } from './crowd.js';
import { stepMonsters } from './monsters.js';
import { stepProjectiles, stepWeapons } from './weapons.js';
import { applyPerks, offerPerks } from './perks.js';
import { stepSpawns } from './spawns.js';
import { stepPickups } from './pickups.js';
import { workOut } from './stats.js';
import { enterFloor } from './floor.js';
import { holdLadder, lookAround, openChests } from './explore.js';
import { bringAllies, createAllies, stepAllies } from './allies.js';
import { companionsOf, createCompanion, hurtCompanion } from './companions.js';
import { bringPet, holdPets, stepPet } from './pets.js';

const PATHS_EVERY = 0.2; // seconds between updates of the direction map
const PATHS_FAR = 70; // squares walked. Monsters farther off than this don't matter
const TOUCH = 1.5; // how close counts as touching

// `floors` are entries from data/floors.js, each with its map read in. `upgrades`
// are the stat changes from the nodes you own. `known` has the squares you saw in
// earlier runs, by the floor's name.
export function createRun(floors, rng, upgrades = [], known = {}) {
  const { time: limit, firstLevel, picks } = workOut(STATS, upgrades);
  const run = {
    floors,
    rng,
    time: 0,
    limit,
    over: null, // or why it ended: 'died' or 'time'
    kills: 0,
    level: 1,
    xp: 0, // since the last level
    gold: 0, // from coins. sim/gold.js works out what the run earns in the end
    known: { ...known }, // and what you see in this run, once you've been there
    upgrades,
    perks: { [PLAYER.weapon]: firstLevel }, // how often each has been picked
    picks, // level ups you haven't picked a perk for yet
    offer: null, // what to pick from: perks, or subclasses. Nothing moves while there is one
    offerFor: null, // the pet or ally that picks a subclass
    pet: null, // the one that is with you. The rest are in `wild`
    petRevived: 0, // times one has got back up
    allies: [], // the ones still with you
    ring: { angle: 0, look: 0, threat: null }, // which way their places are turned, and at whom
    stats: null, // worked out from the upgrades and the perks
    revived: 0, // times you've got back up
    coinAt: 0, // when a monster can next drop a coin, in seconds into the run
    eliteAt: null, // when the next elite arrives, in seconds into the run
    player: {
      x: 0, y: 0,
      fromX: 0, fromY: 0, // where you were one step ago, for smooth drawing
      radius: PLAYER.radius,
      feet: PLAYER.radius,
      hp: 0, // both filled in by applyPerks
      maxHp: 0,
      safe: 0, // seconds left in which nothing can hurt you
      hitAt: -Infinity, // when you were last hurt
      facing: 1,
      moving: false,
    },
    weapons: [],
    events: [], // what happened in the last step, for the screen to show
  };
  applyPerks(run);
  enterFloor(run, 0);
  if (run.stats.petFriend > 0) {
    run.pet = oldFriend(run);
    bringPet(run);
  }
  run.allies = createAllies(run);
  bringAllies(run);
  offerPerks(run); // the picks you start with
  return run;
}

function oldFriend({ rng, stats, player }) {
  const kinds = Object.keys(PETS);
  const kind = kinds[Math.floor(rng() * kinds.length)];
  return createCompanion(kind, player.x, player.y, stats, { level: 1 + stats.petLevel, rng });
}

export function timeLeft(run) {
  return Math.max(0, run.limit - run.time);
}

// `direction` is where the player is steering. `screen` is how much of the floor
// fits on it, as { width, height } in game pixels.
export function stepRun(run, direction, screen, dt) {
  run.events.length = 0;
  if (run.over || run.offer) return;
  run.time += dt;
  stepPlayer(run, direction, dt);
  const view = cameraView(run.map, run.player, screen);
  lookAround(run, view);

  run.pathsWait -= dt;
  if (run.pathsWait <= 0) {
    updatePaths(run.paths, run.map, run.player.x, run.player.y, PATHS_FAR);
    run.pathsWait = PATHS_EVERY;
  }

  stepMonsters(run, view, dt);
  fileCrowd(run.crowd, run.monsters);
  stepPet(run, view, dt);
  stepAllies(run, view, dt);
  stepWeapons(run, dt);
  touchPlayer(run);
  touchCompanions(run);
  stepProjectiles(run, dt);
  stepSpawns(run, view, run.rng, dt);

  // Before the chests, so a chest can't bring you back.
  if (run.player.hp <= 0 && !getBackUp(run)) return end(run, 'died');
  openChests(run);
  stepPickups(run, dt);
  holdPets(run, dt);
  if (timeLeft(run) <= 0) return end(run, 'time');
  if (holdLadder(run, dt)) {
    enterFloor(run, run.depth + 1);
    lookAround(run, cameraView(run.map, run.player, screen));
    run.events.push({ type: 'floor' });
  }
  offerPerks(run);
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

function end(run, reason) {
  run.over = reason;
  run.events.push({ type: 'over' });
}

function stepPlayer(run, direction, dt) {
  const { player } = run;
  player.fromX = player.x;
  player.fromY = player.y;
  player.safe = Math.max(0, player.safe - dt);
  player.moving = direction.x !== 0 || direction.y !== 0;
  if (direction.x !== 0) player.facing = Math.sign(direction.x);
  const stride = run.stats.speed * dt;
  moveBody(run.map, player, direction.x * stride, direction.y * stride);
}

// What the monsters touching you or someone with you do. Only one of them can hurt a body at a
// time, and then it's safe for a moment. That keeps a crowd dangerous without killing
// you at once.
function worstTouch(run, body, armor) {
  if (body.safe > 0) return 0;
  let worst = 0;
  visitNear(run.crowd, body.x, body.y, body.radius + WIDEST + TOUCH, (monster) => {
    if (monster.hp <= 0) return;
    const reach = body.radius + monster.radius + TOUCH;
    if (Math.hypot(monster.x - body.x, monster.y - body.y) > reach) return;
    worst = Math.max(worst, monster.damage);
  });
  return worst && Math.max(1, worst - armor);
}

function touchCompanions(run) {
  for (const body of companionsOf(run)) {
    const worst = worstTouch(run, body, body.now.armor);
    if (worst > 0) hurtCompanion(run, body, worst);
  }
}

function touchPlayer(run) {
  const { player } = run;
  const worst = worstTouch(run, player, run.stats.armor);
  if (worst === 0) return;
  player.hp = Math.max(0, player.hp - worst);
  player.safe = PLAYER.safeTime;
  player.hitAt = run.time;
  run.events.push({ type: 'hurt', x: player.x, y: player.y, amount: worst });
}
