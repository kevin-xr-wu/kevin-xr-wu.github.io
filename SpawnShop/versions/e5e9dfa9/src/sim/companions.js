// What pets and allies have in common: how they get stronger, what they become, and how
// they get hurt and better. What only pets do is in pets.js. How they fight is in attacks.js.

import { ALLIES } from '../data/allies.js';
import { COMPANION, COMPANIONS } from '../data/companions.js';
import { moveBody } from './move.js';
import { workOut } from './stats.js';

// Everyone who is with you.
export const companionsOf = ({ pet, allies }) => (pet ? [pet, ...allies] : allies);

export function createCompanion(kind, x, y, stats, { level = 1, rng = null } = {}) {
  const { radius, moves } = COMPANIONS[kind];
  const [first] = Object.keys(moves);
  const body = {
    kind,
    x, y,
    fromX: x, fromY: y, // where it was one step ago, for smooth drawing
    radius,
    feet: Math.min(radius, 7), // its size against walls
    facing: 1,
    hp: 0, // filled in by grow
    maxHp: 0,
    level,
    xp: 0, // since the last level
    grownAt: -Infinity, // when it last went up a level
    subclass: null, // which one it has become
    now: null, // its numbers, worked out from its level, subclass and your nodes
    moves: [{ id: first, better: stats[`${kind}Skill`] ?? 0, wait: 0, now: null }],
    safe: 0, // seconds left in which nothing can hurt it
    hitAt: -Infinity,
    attack: null, // the one it's in the middle of: { way, now, look, age, struck, and what its way needs }
    sweptAt: -Infinity, // when it last hit everything around it
    look: 0, // steps until it looks around again
    target: null, // the monster it is after
    sees: true, // whether it can walk straight to you
    side: 0, // which side of the monster it stands on: left (-1), right (1) or wherever it can (0)
    settled: false, // it's where it wants to be
    walked: 0, // how far in all, for its steps
    dash: null, // where it's running, in the middle of a dash
    push: 0, // these two are the same as yours, in run.js
    hop: null,
  };
  // One you find at a higher level has already chosen.
  if (canChoose(body)) {
    const open = subclassesOf(body);
    become(body, open[Math.floor(rng() * open.length)]);
  }
  grow(body, stats);
  return body;
}

export const canChoose = ({ level, subclass }) => level >= COMPANION.subclassAt && !subclass;

export const subclassesOf = ({ kind }) => Object.keys(COMPANIONS[kind].subclasses);

// Call grow after it.
export function become(body, id) {
  body.subclass = id;
  body.moves.push({ id: COMPANIONS[body.kind].subclasses[id].move, better: 0, wait: 0, now: null });
}

// What it is by now and what it attacks with, for the screen.
export function describeCompanion({ kind, subclass, moves }) {
  const about = COMPANIONS[kind];
  return { name: about.subclasses[subclass]?.name ?? about.name, attacks: moves.map(({ id }) => about.moves[id].name) };
}

// What a subclass brings, for its card.
export function describeSubclass({ kind }, id) {
  const { subclasses, moves } = COMPANIONS[kind];
  const { name, text, move } = subclasses[id];
  return { name, text, attack: moves[move].name };
}

// What your nodes do for it.
function helpFrom(stats, kind) {
  if (Object.hasOwn(ALLIES, kind)) return { hp: 1, damage: stats.allyDamage, armor: 0, rest: 1 };
  return { hp: stats.petHp, damage: stats.petDamage, armor: stats.petArmor, rest: stats.petRest };
}

// Works out all its numbers. Call it whenever its level or subclass changes.
export function grow(body, stats) {
  const { hp, speed, armor, moves, subclasses } = COMPANIONS[body.kind];
  const help = helpFrom(stats, body.kind);
  const own = workOut({ hp: 1, damage: 1, speed: 1, armor: 0 }, subclasses[body.subclass]?.changes ?? []);
  const grown = (stat) => 1 + COMPANION.grow[stat] * (body.level - 1);
  body.now = {
    speed: speed * own.speed,
    armor: armor + own.armor + help.armor,
    damage: own.damage * grown('damage') * help.damage,
    rest: COMPANION.rest * help.rest,
    stand: Infinity, // how far from a monster it stops
  };

  // More max HP comes filled.
  const maxHp = Math.round(hp * own.hp * grown('hp') * help.hp);
  body.hp += Math.max(0, maxHp - body.maxHp);
  body.maxHp = maxHp;

  for (const move of body.moves) {
    const { way, start, better = [] } = moves[move.id];
    move.now = workOut(start, better.slice(0, move.better).flat());
    move.now.look = `${body.kind}-${move.id}`;
    move.now.damage = Math.max(1, Math.round(move.now.damage * body.now.damage));
    // Close enough to a monster for all of its close moves, and no closer.
    if (way === 'bite' || way === 'sweep') body.now.stand = Math.min(body.now.stand, move.now.area - COMPANION.inside);
  }
  if (body.now.stand === Infinity) body.now.stand = body.radius;
}

export const companionXpToNext = (level) => COMPANION.first * COMPANION.growth ** (level - 1);

export function gainCompanionXp(run, amount) {
  for (const body of companionsOf(run)) {
    body.xp += amount;
    while (body.xp >= companionXpToNext(body.level)) {
      body.xp -= companionXpToNext(body.level);
      body.level++;
      body.grownAt = run.time;
      grow(body, run.stats);
    }
  }
}

// Puts it next to you, wherever it was.
export function putBeside({ map, player }, body, dx, dy) {
  body.x = player.x;
  body.y = player.y;
  moveBody(map, body, dx, dy);
  body.fromX = body.x;
  body.fromY = body.y;
  forgetFight(body);
}

export function forgetFight(body) {
  Object.assign(body, { dash: null, hop: null, attack: null, target: null, look: 0 });
}

// The start of each of its steps. It recovers when nothing has hurt it for a while.
export function rest(run, body, dt) {
  body.walked += Math.hypot(body.x - body.fromX, body.y - body.fromY);
  body.fromX = body.x;
  body.fromY = body.y;
  body.safe = Math.max(0, body.safe - dt);
  if (run.time - body.hitAt > COMPANION.restAfter) {
    body.hp = Math.min(body.maxHp, body.hp + body.maxHp * body.now.rest * dt);
  }
  for (const move of body.moves) move.wait = Math.max(0, move.wait - dt);
}

export function hurtCompanion(run, body, amount, by) {
  body.hp = Math.max(0, body.hp - amount);
  body.safe = COMPANION.safeTime;
  body.hitAt = run.time;
  const { x, y, kind } = body;
  run.events.push({ type: 'companionHurt', x, y, amount, by });
  if (body.hp > 0) return;
  if (body === run.pet && run.petRevived < run.stats.petRevives) {
    run.petRevived++;
    body.hp = Math.ceil(body.maxHp / 2);
    body.safe = COMPANION.safeAfterRevive;
    run.events.push({ type: 'petRevive', x, y, kind });
    return;
  }
  if (body === run.pet) run.pet = null;
  else run.allies = run.allies.filter((one) => one !== body); // until the next run
  run.events.push({ type: 'companionGone', x, y, kind });
}

export function healCompanions(run, amount) {
  for (const body of companionsOf(run)) {
    const healed = Math.min(amount, body.maxHp - body.hp);
    body.hp += healed;
    if (healed >= 1) run.events.push({ type: 'companionHeal', x: body.x, y: body.y, amount: Math.round(healed) });
  }
}
