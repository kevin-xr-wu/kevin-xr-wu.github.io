// Pets: where wild ones wait, how you take one, what it learns, and how it gets
// hurt and better. A wild pet and yours are the same thing, so one you swap keeps its
// level, moves and HP. How a pet walks and fights is in pet-fight.js.

import { PET, PETS, PET_PERKS } from '../data/pets.js';
import { TILE, isSolid, tileCentre } from './map.js';
import { moveBody } from './move.js';
import { workOut } from './stats.js';

const TRIES = 200; // to find a spot for each wild one

export function createPet(kind, x, y, stats, { level = 1, rng = null } = {}) {
  const { radius, moves } = PETS[kind];
  const [first] = Object.keys(moves);
  const pet = {
    kind,
    x, y,
    fromX: x, fromY: y, // where it was one step ago, for smooth drawing
    radius,
    feet: Math.min(radius, 7), // its size against walls
    facing: 1,
    hp: 0, // filled in by growPet
    maxHp: 0,
    level,
    xp: 0, // since the last level
    picks: 0, // level ups you haven't made a pick for yet
    learned: { [first]: 1 }, // how often each move and perk has been picked
    now: null, // its numbers, worked out from its level, picks and your nodes
    moves: [], // { id, wait, now }
    safe: 0, // seconds left in which nothing can hurt it
    hitAt: -Infinity,
    attack: null, // the one it's in the middle of: { way, now, look, age, struck, hit or thrown }
    sweptAt: -Infinity, // when it last hit everything around it
    look: 0, // steps until it looks for a monster again
    target: null, // the monster it is after
    sees: true, // whether it can walk straight to you
    side: 0, // which side of the monster it stands on: left (-1), right (1) or wherever it can (0)
    settled: false, // it's where it wants to be, next to a monster
    dash: null, // where it's running, in the middle of a dash
    found: false, // on the minimap
    held: 0, // how long you've been next to it
    left: false, // you just swapped it, and haven't stepped away yet
  };
  // The picks a higher level comes with are made for you.
  for (let i = 1; i < level; i++) {
    const open = availablePicks(pet);
    if (open.length > 0) learn(pet, open[Math.floor(rng() * open.length)]);
  }
  growPet(pet, stats);
  return pet;
}

const mostOf = ({ kind }, id) => (PETS[kind].moves[id]?.levels.length ?? PET_PERKS[id].most);

export function availablePicks(pet) {
  const all = [...Object.keys(PETS[pet.kind].moves), ...Object.keys(PET_PERKS)];
  return all.filter((id) => (pet.learned[id] ?? 0) < mostOf(pet, id));
}

// What the next pick does, for its card.
export function describePick(pet, id) {
  const level = (pet.learned[id] ?? 0) + 1;
  const move = PETS[pet.kind].moves[id];
  return {
    name: (move ?? PET_PERKS[id]).name,
    text: move ? move.levels[level - 1].text : PET_PERKS[id].text,
    level,
    most: mostOf(pet, id),
    isMove: Boolean(move),
  };
}

export function learn(pet, id) {
  pet.learned[id] = (pet.learned[id] ?? 0) + 1;
}

// Works out all its numbers. Call it whenever its level or picks change.
export function growPet(pet, stats) {
  const { hp, speed, armor, moves } = PETS[pet.kind];
  const picked = Object.entries(PET_PERKS).flatMap(([id, { changes }]) => Array(pet.learned[id] ?? 0).fill(changes).flat());
  const own = workOut({ hp: 1, damage: 1, speed: 1, haste: 1 }, picked);
  const grown = 1 + PET.grow * (pet.level - 1);
  pet.now = {
    speed: speed * own.speed,
    armor: armor + stats.petArmor,
    damage: own.damage * grown * stats.petDamage,
    haste: own.haste,
  };

  // More max HP comes filled.
  const maxHp = Math.round(hp * own.hp * grown * stats.petHp);
  pet.hp += Math.max(0, maxHp - pet.maxHp);
  pet.maxHp = maxHp;

  pet.now.stand = Infinity;
  for (const [id, { way }] of Object.entries(moves)) {
    if (!pet.learned[id]) continue;
    let move = pet.moves.find((one) => one.id === id);
    if (!move) pet.moves.push((move = { id, wait: 0, now: null }));
    const { start, levels } = moves[id];
    move.now = workOut(start, levels.slice(0, pet.learned[id]).flatMap(({ changes }) => changes));
    move.now.damage = Math.max(1, Math.round(move.now.damage * pet.now.damage));
    move.now.cooldown /= pet.now.haste;
    // Close enough to a monster for all of its close moves, and no closer.
    if (way === 'bite' || way === 'sweep') pet.now.stand = Math.min(pet.now.stand, move.now.area - PET.inside);
  }
  if (pet.now.stand === Infinity) pet.now.stand = pet.radius;
}

// Spots for a floor's wild pets: open on all sides, spread out, and away from the
// start and the other `spots`. `walk` says how many squares it is from the start.
export function pickPetSpots(map, floor, rng, spots, walk) {
  const chosen = [];
  const near = (a, b, squares) => Math.hypot(a.x - b.x, a.y - b.y) < squares * TILE;
  for (let tries = 0; chosen.length < (floor.pets?.count ?? 0) && tries < floor.pets.count * TRIES; tries++) {
    const tx = Math.floor(rng() * map.cols);
    const ty = Math.floor(rng() * map.rows);
    if (!isOpen(map, tx, ty)) continue;
    const spot = tileCentre(tx, ty);
    const far = walk(spot);
    if (far < PET.fromStart || far === Infinity) continue;
    if (spots.some((other) => near(spot, other, PET.fromSpots))) continue;
    if (chosen.some((other) => near(spot, other, PET.apart))) continue;
    chosen.push(spot);
  }
  return chosen;
}

function isOpen(map, tx, ty) {
  for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) if (isSolid(map, x, y)) return false;
  return true;
}

// The wild pets for those spots, as many of each kind as of the others.
export function createWild({ pets }, spots, rng, stats) {
  return spots.map(({ x, y }, i) => {
    const pet = createPet(pets.kinds[i % pets.kinds.length], x, y, stats, { level: pets.level + stats.petLevel, rng });
    pet.found = stats.petTracks > 0;
    return pet;
  });
}

// Puts your pet next to you, wherever it was.
export function bringPet({ map, pet, player }) {
  if (!pet) return;
  pet.x = player.x;
  pet.y = player.y;
  moveBody(map, pet, -player.facing * PET.near, 4);
  pet.fromX = pet.x;
  pet.fromY = pet.y;
  pet.dash = null;
  pet.attack = null;
  pet.target = null;
  pet.look = 0;
}

// Stand next to a wild pet for a moment and it comes with you.
export function holdPets(run, dt) {
  const { player } = run;
  for (const pet of run.wild) {
    if (Math.hypot(pet.x - player.x, pet.y - player.y) >= PET.reach) {
      pet.held = 0;
      pet.left = false;
      continue;
    }
    if (pet.left) continue; // or the two would swap back and forth
    pet.held += dt;
    if (pet.held >= PET.hold) return takePet(run, pet);
  }
}

// If you already have one, it waits where the new one was.
function takePet(run, pet) {
  const old = run.pet;
  run.wild = run.wild.filter((one) => one !== pet);
  if (old) {
    Object.assign(old, { x: pet.x, y: pet.y, fromX: pet.x, fromY: pet.y, dash: null, attack: null, target: null, held: 0, left: true, found: true });
    run.wild.push(old);
  }
  pet.held = 0;
  pet.look = 0;
  pet.safe = Math.max(pet.safe, PET.safeTime);
  run.pet = pet;
  run.seen.changes++;
  run.events.push({ type: 'pet', x: pet.x, y: pet.y, kind: pet.kind, left: old?.kind ?? null });
}

export function hurtPet(run, amount) {
  const { pet } = run;
  pet.hp = Math.max(0, pet.hp - amount);
  pet.safe = PET.safeTime;
  pet.hitAt = run.time;
  const { x, y, kind } = pet;
  run.events.push({ type: 'petHurt', x, y, amount });
  if (pet.hp > 0) return;
  if (run.petRevived < run.stats.petRevives) {
    run.petRevived++;
    pet.hp = Math.ceil(pet.maxHp / 2);
    pet.safe = PET.safeAfterRevive;
    run.events.push({ type: 'petRevive', x, y, kind });
    return;
  }
  run.pet = null;
  run.events.push({ type: 'petGone', x, y, kind });
}

export function healPet(run, amount) {
  const { pet } = run;
  if (!pet) return;
  const healed = Math.min(amount, pet.maxHp - pet.hp);
  pet.hp += healed;
  if (healed >= 1) run.events.push({ type: 'petHeal', x: pet.x, y: pet.y, amount: Math.round(healed) });
}
