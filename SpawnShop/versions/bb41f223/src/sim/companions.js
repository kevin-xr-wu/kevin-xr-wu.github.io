// What pets and allies have in common: what they learn, and how they get stronger, hurt
// and better. What only pets do is in pets.js. How they fight is in attacks.js.

import { ALLIES } from '../data/allies.js';
import { COMPANION, COMPANIONS, COMPANION_PERKS } from '../data/companions.js';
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
    picks: 0, // level ups you haven't made a pick for yet
    learned: { [first]: 1 + (stats[`${kind}Skill`] ?? 0) }, // how often each move and perk has been picked
    now: null, // its numbers, worked out from its level, picks and your nodes
    moves: [], // { id, wait, now }
    safe: 0, // seconds left in which nothing can hurt it
    hitAt: -Infinity,
    attack: null, // the one it's in the middle of: { way, now, look, age, struck, and what its way needs }
    sweptAt: -Infinity, // when it last hit everything around it
    look: 0, // steps until it looks around again
    target: null, // the monster it is after
    sees: true, // whether it can walk straight to you
    side: 0, // which side of the monster it stands on: left (-1), right (1) or wherever it can (0)
    settled: false, // it's where it wants to be
    dash: null, // where it's running, in the middle of a dash
  };
  // The picks a higher level comes with are made for you.
  for (let i = 1; i < level; i++) {
    const open = availablePicks(body);
    if (open.length > 0) learn(body, open[Math.floor(rng() * open.length)]);
  }
  grow(body, stats);
  return body;
}

const mostOf = ({ kind }, id) => (COMPANIONS[kind].moves[id]?.levels.length ?? COMPANION_PERKS[id].most);

export function availablePicks(body) {
  const all = [...Object.keys(COMPANIONS[body.kind].moves), ...Object.keys(COMPANION_PERKS)];
  return all.filter((id) => (body.learned[id] ?? 0) < mostOf(body, id));
}

// What the next pick does, for its card.
export function describePick(body, id) {
  const level = (body.learned[id] ?? 0) + 1;
  const move = COMPANIONS[body.kind].moves[id];
  return {
    name: (move ?? COMPANION_PERKS[id]).name,
    text: move ? move.levels[level - 1].text : COMPANION_PERKS[id].text,
    level,
    most: mostOf(body, id),
    isMove: Boolean(move),
  };
}

export function learn(body, id) {
  body.learned[id] = (body.learned[id] ?? 0) + 1;
}

// What your nodes do for it.
function helpFrom(stats, kind) {
  if (Object.hasOwn(ALLIES, kind)) return { hp: 1, damage: stats.allyDamage, armor: 0, rest: 1 };
  return { hp: stats.petHp, damage: stats.petDamage, armor: stats.petArmor, rest: stats.petRest };
}

// Works out all its numbers. Call it whenever its level or picks change.
export function grow(body, stats) {
  const { hp, speed, armor, moves } = COMPANIONS[body.kind];
  const help = helpFrom(stats, body.kind);
  const picked = Object.entries(COMPANION_PERKS).flatMap(([id, { changes }]) => Array(body.learned[id] ?? 0).fill(changes).flat());
  const own = workOut({ hp: 1, damage: 1, speed: 1, haste: 1 }, picked);
  const grown = 1 + COMPANION.grow * (body.level - 1);
  body.now = {
    speed: speed * own.speed,
    armor: armor + help.armor,
    damage: own.damage * grown * help.damage,
    haste: own.haste,
    rest: COMPANION.rest * help.rest,
    stand: Infinity, // how far from a monster it stops
  };

  // More max HP comes filled.
  const maxHp = Math.round(hp * own.hp * grown * help.hp);
  body.hp += Math.max(0, maxHp - body.maxHp);
  body.maxHp = maxHp;

  for (const [id, { way }] of Object.entries(moves)) {
    if (!body.learned[id]) continue;
    let move = body.moves.find((one) => one.id === id);
    if (!move) body.moves.push((move = { id, wait: 0, now: null }));
    const { start, levels } = moves[id];
    move.now = workOut(start, levels.slice(0, body.learned[id]).flatMap(({ changes }) => changes));
    move.now.damage = Math.max(1, Math.round(move.now.damage * body.now.damage));
    move.now.cooldown /= body.now.haste;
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
      body.picks++;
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
  Object.assign(body, { dash: null, attack: null, target: null, look: 0 });
}

// The start of each of its steps. It recovers when nothing has hurt it for a while.
export function rest(run, body, dt) {
  body.fromX = body.x;
  body.fromY = body.y;
  body.safe = Math.max(0, body.safe - dt);
  if (run.time - body.hitAt > COMPANION.restAfter) {
    body.hp = Math.min(body.maxHp, body.hp + body.maxHp * body.now.rest * dt);
  }
  for (const move of body.moves) move.wait = Math.max(0, move.wait - dt);
}

export function hurtCompanion(run, body, amount) {
  body.hp = Math.max(0, body.hp - amount);
  body.safe = COMPANION.safeTime;
  body.hitAt = run.time;
  const { x, y, kind } = body;
  run.events.push({ type: 'companionHurt', x, y, amount });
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
