// Which picture of a figure to show. A walk goes by how far the figure has come, never by the
// clock, so its feet stay where they are on the ground.

import { COMPANION } from '../data/companions.js';

// How many pictures each sheet has. The ones that aren't here have 3.
const SHEETS = { hero: 48, warrior: 9, 'warrior-attack': 8, goblin: 9 };
export const picturesIn = (name) => SHEETS[name] ?? 3;

// `pace` is how far a figure gets with each picture, in game pixels. In the walks of 8 a foot
// that is down moves back by just as much from one picture to the next.
const SHORT_WALK = { pictures: [0, 1, 0, 2], pace: 9 }; // standing, one foot up, standing, the other
const FULL_WALK = { pictures: [1, 2, 3, 4, 5, 6, 7, 8], pace: 4 };
export const walkFor = (count) => (count < 9 ? SHORT_WALK : FULL_WALK);

export function walkingPicture({ pictures, pace }, walked) {
  return pictures[Math.floor(walked / pace) % pictures.length];
}

// The hero's sheet has the same standing picture and 8 steps for every way to hold the arm.
export const HERO = { carry: 0, windUp: 9, release: 18, follow: 27, reach: 36, hurt: 45, knees: 46, lying: 47 };
const BOTH_FEET_UP = 8;
const HURT_TIME = 0.2;
const FALL = { knees: 0.12, lying: 0.38 }; // seconds after the end
const LONGEST_THROW = 0.45;

// `ended` is how long ago the run ended, in seconds.
export function heroPicture({ time, player, knife, over }, ended = 0) {
  if (over === 'died') return ended < FALL.knees ? HERO.hurt : ended < FALL.lying ? HERO.knees : HERO.lying;
  if (time - player.hitAt < HURT_TIME) return HERO.hurt;
  const moving = player.x !== player.fromX || player.y !== player.fromY;
  const step = player.hop && !player.hop.climb ? BOTH_FEET_UP : moving ? walkingPicture(FULL_WALK, player.walked) : 0;
  return armOf(knife, time) + step;
}

// The faster you throw, the faster the arm goes.
function armOf({ now, wait, thrownAt }, time) {
  const beat = Math.min(now.cooldown, LONGEST_THROW);
  const part = (time - thrownAt) / beat;
  if (part < 0.2) return HERO.release;
  if (part < 0.45) return HERO.follow;
  if (part < 0.7) return HERO.reach;
  return wait > 0 && wait < beat * 0.25 ? HERO.windUp : HERO.carry;
}

const ATTACKS = {
  3: { windUp: [0], strike: [1], recover: [2], hit: 1 },
  8: { windUp: [0, 1, 2], strike: [3, 4, 5], recover: [6, 7], hit: 4 },
};

const during = (pictures, part) => pictures[Math.min(pictures.length - 1, Math.floor(part * pictures.length))];

// Which picture of its attack a pet or an ally shows. Undefined if it isn't attacking. While a
// hit of its own `holds` it, it stays in its strike.
export function attackPicture(count, time, { attack, dash, sweptAt }, holds) {
  const { windUp, strike, recover } = COMPANION.attack;
  const pictures = ATTACKS[count];
  if (holds || dash) return pictures.hit;
  const swept = (time - sweptAt) / strike;
  if (swept < 1) return during(pictures.strike, swept);
  if (!attack) return undefined;
  const { age } = attack;
  if (age < windUp) return during(pictures.windUp, age / windUp);
  if (age < windUp + strike) return during(pictures.strike, (age - windUp) / strike);
  return during(pictures.recover, (age - windUp - strike) / recover);
}

// A monster's strike: back, all the way out, half back. `part` goes from 0 to 1.
export const strikePicture = (part) => (part < 0.2 ? 0 : part < 0.65 ? 1 : 2);
