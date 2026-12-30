// Pets: where wild ones wait, how you take one, and how yours stays with you. A wild pet
// and yours are the same thing, so one you swap keeps its level, moves and HP. What is general
// about fighting beside you is in companions.js.

import { COMPANION } from '../data/companions.js';
import { PET, PETS } from '../data/pets.js';
import { stepAttack, stepDash, standsStill, useMoves } from './attacks.js';
import { createCompanion, forgetFight, putBeside, rest } from './companions.js';
import { TILE, isSolid, tileCentre } from './map.js';
import { moveBody } from './move.js';
import { nextPoint } from './paths.js';
import { canFollowOver, pushEdge, stepHop } from './hop.js';
import { LOOK_EVERY, canWalkTo, chooseFight, distance, turnTo, walkBeside, walkTo } from './walk.js';

const TRIES = 200; // to find a spot for each wild one

export function createWildPet(kind, x, y, stats, options) {
  return Object.assign(createCompanion(kind, x, y, stats, options), {
    found: false, // on the minimap
    held: 0, // how long you've been next to it
    left: false, // you just swapped it, and haven't stepped away yet
  });
}

// Spots for a floor's wild pets: open on all sides, spread out, and away from the
// start and the other `spots`. `walk` says how many squares it is from the start.
export function pickPetSpots(map, floor, rng, spots, walk) {
  const chosen = [];
  const near = (a, b, squares) => Math.hypot(a.x - b.x, a.y - b.y) < squares * TILE;
  for (let tries = 0; chosen.length < (floor.pets?.count ?? 0) && tries < floor.pets.count * TRIES; tries++) {
    const tx = Math.floor(rng() * map.cols);
    const ty = Math.floor(rng() * map.rows);
    if (!isOpen(map, tx, ty) || map.calm[ty * map.cols + tx]) continue; // never on a path between rooms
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
    const pet = createWildPet(pets.kinds[i % pets.kinds.length], x, y, stats, { level: pets.level + stats.petLevel, rng });
    pet.found = stats.petTracks > 0;
    return pet;
  });
}

export function bringPet(run) {
  if (run.pet) putBeside(run, run.pet, -run.player.facing * PET.near, 4);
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
    forgetFight(old);
    Object.assign(old, { x: pet.x, y: pet.y, fromX: pet.x, fromY: pet.y, held: 0, left: true, found: true });
    run.wild.push(old);
  }
  pet.held = 0;
  pet.look = 0;
  pet.safe = Math.max(pet.safe, COMPANION.safeTime);
  run.pet = pet;
  run.seen.changes++;
  run.events.push({ type: 'pet', x: pet.x, y: pet.y, kind: pet.kind, left: old?.kind ?? null });
}

// Yours goes for monsters that come close to you, and otherwise stays by your side.
export function stepPet(run, view, dt) {
  const { pet, player } = run;
  if (!pet) return;
  rest(run, pet, dt);
  if (pet.dash) return stepDash(run, pet, dt);
  if (pet.hop) return stepHop(run.map, pet, dt);

  if (distance(pet, player) > Math.max(view.width, view.height)) bringPet(run);
  if (--pet.look < 0 || pet.target?.hp <= 0) {
    pet.look = LOOK_EVERY;
    pet.target = PETS[pet.kind].aloof ? null : chooseFight(run, pet, PET.stray);
    pet.sees = canWalkTo(run.map, pet, player);
  }
  stepAttack(run, pet, dt);
  if (!standsStill(pet)) walk(run, dt);
  useMoves(run, pet);
}

function walk({ map, paths, player, pet, stats }, dt) {
  if (pet.target) return walkBeside(map, pet, pet.target, dt);
  const gap = distance(pet, player) - PET.near;
  if (gap < -PET.near / 2) {
    // Out from under your feet, to whichever side it's on.
    moveBody(map, pet, (Math.sign(pet.x - player.x) || -player.facing) * pet.now.speed * dt, 0);
  }
  if (gap <= 0) return;
  const over = canFollowOver(map, pet, player, stats.climb > 0);
  const point = (!over && !pet.sees && nextPoint(paths, map, pet.x, pet.y)) || player;
  const speed = Math.max(pet.now.speed, stats.speed * COMPANION.hurry);
  turnTo(pet, point.x);
  walkTo(map, pet, point, Math.min(speed * dt, gap));
  if (over) pushEdge(map, pet, player.x - pet.x, player.y - pet.y, dt, stats.climb > 0);
}
