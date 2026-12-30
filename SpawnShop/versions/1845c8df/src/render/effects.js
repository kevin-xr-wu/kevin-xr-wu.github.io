// Short-lived things that only matter to the eye: damage numbers, sparks, how a hit throws
// a monster back, the ones that fall, and the shake. The rules say what happened; this
// shows it, and never changes them.

import { ATTACK_LOOKS, BOSS_LOOKS, weightOf } from './attack-looks.js';

const MOST = 120;
const NUMBER_TIME = 0.6;
const PUFF_TIME = 0.35;
const BURST_TIME = 0.25;
const SPARK_TIME = 0.2;
const ATTACK_TIME = 0.31;
const TRAIL_TIME = 0.36; // of each piece, so you see most of a dash at once
const FALL_TIME = 0.55; // of a beaten monster, until nothing is left of it
const RECOIL_TIME = 0.16; // for a monster that was hit to be back where it really is
const SHAKE_TIME = 0.2;
const STRIKE_TIME = 0.28; // of a monster that just hurt someone
const PIECE_TIME = 0.55; // of what flies off something you gathered
const HEAT_TIME = 0.55; // of flames all over the ground
const PIECES = 12;
const HURT_SHAKE = 3; // game pixels
const SLAM_SHAKE = 4; // when a boss hits the ground
const LARGE_FIRE = 38; // from this radius the larger of the two fires fits better
const PUFFS = ['chest', 'pet', 'companionGone', 'petRevive', 'guard']; // what they show

// `calm` is for people who ask for less motion: nothing freezes, shakes or is thrown back.
// `shakes` says if the screen may shake right now, because the settings can change during a run.
export function createEffects({ calm = false, shakes = () => !calm } = {}) {
  const effects = {
    numbers: [],
    puffs: [],
    bursts: [], // the edge of a blow around a hit
    sparks: [],
    attacks: [], // what the attacks of your weapon and your pet cover
    trails: [],
    fallen: [], // monsters on their way down
    pieces: [], // of what you gathered
    heats: [], // ground that went up in flames
    jolts: new Map(), // the monsters that were just hit, and where
    holds: new Map(), // the kinds of pet that just hit something, and for how long
    strikes: new Map(), // the monsters that just hurt someone, and how far into their strike they are
    ended: 0, // seconds since the run ended
    over: false,
    shake: 0,
    strength: 0, // of the shake

    step(events, dt) {
      for (const event of events) take(effects, event, calm, shakes);
      effects.numbers = grow(effects.numbers, NUMBER_TIME, dt);
      effects.puffs = grow(effects.puffs, PUFF_TIME, dt);
      effects.bursts = grow(effects.bursts, BURST_TIME, dt);
      effects.sparks = grow(effects.sparks, SPARK_TIME, dt);
      effects.attacks = grow(effects.attacks, ATTACK_TIME, dt);
      effects.trails = grow(effects.trails, TRAIL_TIME, dt);
      effects.fallen = grow(effects.fallen, FALL_TIME, dt);
      effects.pieces = grow(effects.pieces, PIECE_TIME, dt);
      effects.heats = grow(effects.heats, HEAT_TIME, dt);
      for (const [body, jolt] of effects.jolts) {
        jolt.age += dt;
        if (jolt.age >= jolt.hold + RECOIL_TIME) effects.jolts.delete(body);
      }
      for (const [kind, left] of effects.holds) {
        if (left <= dt) effects.holds.delete(kind);
        else effects.holds.set(kind, left - dt);
      }
      for (const [body, age] of effects.strikes) {
        const next = age + dt / STRIKE_TIME;
        if (next < 1) effects.strikes.set(body, next);
        else effects.strikes.delete(body);
      }
      if (effects.over) effects.ended += dt;
      effects.shake = Math.max(0, effects.shake - dt);
    },

    // Where a monster that was just hit looks like it is: frozen, then thrown back, then
    // back to where it really is.
    placeOf(body, x, y) {
      const jolt = effects.jolts.get(body);
      if (!jolt) return { x, y };
      if (jolt.age < jolt.hold) return { x: jolt.x, y: jolt.y };
      const part = (jolt.age - jolt.hold) / RECOIL_TIME;
      const back = Math.sin(part * Math.PI) * jolt.recoil; // out and in again
      const lag = (1 - part) ** 2; // it makes up for the freeze
      return { x: x + (jolt.x - x) * lag + jolt.dirX * back, y: y + (jolt.y - y) * lag + jolt.dirY * back };
    },

    // How far to move the picture, in game pixels.
    shakeOffset() {
      const strength = (effects.shake / SHAKE_TIME) * effects.strength;
      return { x: Math.sin(effects.shake * 90) * strength, y: Math.cos(effects.shake * 70) * strength };
    },
  };
  return effects;
}

function take(effects, event, calm, shakes) {
  const { type, x, y, amount, look } = event;
  const number = (kind, down = 0, text = String(amount)) => effects.numbers.push({ kind, x, y: y + down, text, age: 0 });
  const shake = (strength) => {
    if (strength === 0 || !shakes()) return;
    effects.strength = effects.shake > 0 ? Math.max(effects.strength, strength) : strength;
    effects.shake = SHAKE_TIME;
  };
  if (type === 'floor') return clear(effects);
  if (type === 'over') effects.over = true;
  if (event.by) effects.strikes.set(event.by, 0);
  if (type === 'hit' || type === 'chip') {
    number('hit');
    hit(effects, event, calm);
  }
  if (type === 'hurt') {
    number('hurt');
    shake(HURT_SHAKE);
  }
  if (type === 'companionHurt') number('hurt', 10);
  if ((type === 'chest' || type === 'heal' || type === 'companionHeal') && amount > 0) number('heal', 12, `+${amount}`);
  if (type === 'burst') effects.bursts.push({ x, y, size: event.size, age: 0 });
  if (type === 'blast') blast(effects, event, shake);
  if (type === 'attack') {
    effects.attacks.push({ ...event, age: 0 });
    shake(weightOf(look).shake);
  }
  if (type === 'bounce' || type === 'crash') scatterSparks(effects, event);
  if (type === 'crash') shake(SLAM_SHAKE);
  if (type === 'path') effects.trails.push(...piecesOf(event));
  if (type === 'kill') {
    const { kind, elite, facing } = event.body;
    const far = calm ? 0 : 8 + weightOf(look).recoil;
    effects.jolts.delete(event.body);
    effects.fallen.push({ x, y, kind, elite, facing, dirX: event.dirX, dirY: event.dirY, far, age: 0 });
    if (elite) shake(HURT_SHAKE);
  }
  if (type === 'broken') breakUp(effects, event, calm);
  if (PUFFS.includes(type)) {
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + x;
      effects.puffs.push({ x, y, dirX: Math.cos(angle), dirY: Math.sin(angle), age: 0 });
    }
  }
}

// Dust where a toad comes down, and what the bosses do to the ground. Everything else that goes
// off is fire.
function blast(effects, { x, y, size, look, holes, hole }, shake) {
  if (look === 'slam' || holes) shake(SLAM_SHAKE);
  if (holes) effects.heats.push({ x, y, size, holes, hole, age: 0 });
  else if (look === 'leap') effects.bursts.push({ x, y, size, age: 0 });
  else if (look in BOSS_LOOKS) effects.attacks.push({ look, x, y, size, facing: 1, age: 0 });
  else effects.attacks.push({ look: size > LARGE_FIRE ? 'large-fire' : 'small-fire', x, y, size, facing: 1, age: 0 });
}

// Where hot iron, or a mammoth, hits a wall.
function scatterSparks(effects, { x, y }) {
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4 + x;
    effects.sparks.push({ x, y: y + 5, dirX: Math.cos(angle), dirY: Math.sin(angle), reach: 9 + (i % 3) * 3, age: 0 });
  }
}

// Something you gathered bursts into pieces of itself. `far` and `high` are how far each one flies.
function breakUp(effects, { x, y, body }, calm) {
  effects.jolts.delete(body);
  for (let i = 0; i < (calm ? 0 : PIECES); i++) {
    const angle = i * 2.4 + x;
    const part = ((i * 0.618 + y * 0.13) % 1);
    effects.pieces.push({ x, y, kind: body.kind, index: i, dirX: Math.cos(angle), dirY: Math.sin(angle) * 0.6, far: 10 + part * 18, high: 12 + part * 14, age: 0 });
  }
}

function hit(effects, { x, y, look, dirX, dirY, body }, calm) {
  const weight = weightOf(look);
  // Sparks fly on in the direction of the blow.
  for (let i = 0; i < weight.sparks; i++) {
    const angle = Math.atan2(dirY, dirX) + (((i * 0.618 + x * 0.13) % 1) - 0.5) * 2.4;
    const reach = 10 + ((i * 7 + y) % 5) * 2 + weight.recoil;
    effects.sparks.push({ x, y, dirX: Math.cos(angle), dirY: Math.sin(angle), reach, age: 0 });
  }
  if (calm) return;
  if (weight.hold > 0 && look.includes('-')) effects.holds.set(look.split('-')[0], weight.hold);
  // One that is still frozen from another hit stays where it was.
  const before = effects.jolts.get(body);
  const held = before && before.age < before.hold;
  const recoil = weight.recoil / Math.max(1, body.weight);
  effects.jolts.set(body, { x: held ? before.x : x, y: held ? before.y : y, dirX, dirY, hold: weight.hold, recoil, age: 0 });
}

function clear(effects) {
  for (const list of ['numbers', 'puffs', 'bursts', 'sparks', 'attacks', 'trails', 'fallen', 'pieces', 'heats']) effects[list] = [];
  effects.jolts.clear();
  effects.holds.clear();
  effects.strikes.clear();
}

// The pieces of trail for the part of a path from `from` to `to`, which is now at (x, y).
function piecesOf({ look, x, y, dirX, dirY, from, to }) {
  const { length } = ATTACK_LOOKS[look];
  const pieces = [];
  for (let i = Math.ceil(from / length - 0.5); (i + 0.5) * length < to; i++) {
    const back = to - (i + 0.5) * length;
    pieces.push({ look, x: x - dirX * back, y: y - dirY * back, dirX, dirY, age: 0 });
  }
  return pieces;
}

export const NUMBER_RISE = 14;
export const PUFF_REACH = 14;

function grow(list, time, dt) {
  for (const item of list) item.age += dt / time; // from 0 to 1
  return list.filter((item) => item.age < 1).slice(-MOST);
}
