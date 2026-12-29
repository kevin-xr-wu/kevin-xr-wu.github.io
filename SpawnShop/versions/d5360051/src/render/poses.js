// Which picture of a figure to show. A walk goes by how far the figure has come, never by the
// clock, so its feet stay where they are on the ground.

import { COMPANION } from '../data/companions.js';

// How far each figure gets with every picture of its walk, in game pixels. A foot that is down
// moves back by just as much from one picture to the next. For the ones that fly, which never
// touch the ground, a smaller number is a faster beat.
const PACES = {
  hero: 4, warrior: 4, archer: 4, mage: 4,
  guardian: 4, berserker: 4, sniper: 4, ranger: 4, pyromancer: 4, warder: 4,
  goblin: 4, wolf: 4, myconid: 2,
  cobra: 4, scorpion: 3, mummy: 3,
  'mountain-goat': 4, bat: 3.5, 'rock-golem': 3,
  kobold: 3, 'cave-spider': 3, 'crystal-beetle': 3,
  'bone-guard': 4, wraith: 8, gargoyle: 3,
  toad: 3, dragonfly: 2.5, troll: 3,
  scarecrow: 4, crow: 4, snail: 3,
  imp: 4, salamander: 4, crab: 3,
  draugr: 4, hare: 4, walrus: 3,
  'hollow-oak': 3, 'pale-stag': 5, 'last-sentinel': 4,
  fox: 4, owl: 5, tortoise: 3, hawk: 5, bear: 3, 'snow-leopard': 4,
};
export const paceOf = (name) => PACES[name];

// Which figure to show for a pet or an ally. An ally's subclass has one of its own. A pet's
// doesn't, so a pet looks the same all run.
export const lookOf = ({ kind, subclass }) => (subclass in PACES ? subclass : kind);

// How many pictures each sheet has: standing and 8 steps for a walk, 8 for the attack of a pet
// or an ally, and 3 for a monster's strike.
const STEPS = 8;
const FRIENDS = [
  'warrior', 'archer', 'mage', 'guardian', 'berserker', 'sniper', 'ranger', 'pyromancer', 'warder',
  'fox', 'owl', 'tortoise', 'hawk', 'bear', 'snow-leopard',
];
export function picturesIn(name) {
  if (name === 'hero') return 48;
  if (name in PACES) return 1 + STEPS;
  return FRIENDS.includes(name.replace('-attack', '')) ? 8 : 3;
}

// The first picture is for standing still, so a walk never shows it.
export const walkingPicture = (pace, walked) => 1 + (Math.floor(walked / pace) % STEPS);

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
  const step = player.hop && !player.hop.climb ? BOTH_FEET_UP : moving ? walkingPicture(PACES.hero, player.walked) : 0;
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

const ATTACK = { windUp: [0, 1, 2], strike: [3, 4, 5], recover: [6, 7], hit: 4 };

const during = (pictures, part) => pictures[Math.min(pictures.length - 1, Math.floor(part * pictures.length))];

// Which picture of its attack a pet or an ally shows. Undefined if it isn't attacking. While a
// hit of its own `holds` it, it stays in its strike.
export function attackPicture(time, { attack, dash, sweptAt }, holds) {
  const { windUp, strike, recover } = COMPANION.attack;
  if (holds || dash) return ATTACK.hit;
  const swept = (time - sweptAt) / strike;
  if (swept < 1) return during(ATTACK.strike, swept);
  if (!attack) return undefined;
  const { age } = attack;
  if (age < windUp) return during(ATTACK.windUp, age / windUp);
  if (age < windUp + strike) return during(ATTACK.strike, (age - windUp) / strike);
  return during(ATTACK.recover, (age - windUp - strike) / recover);
}

// A monster's strike: back, all the way out, half back. `part` goes from 0 to 1.
export const DRAWN_BACK = 0;
export const ALL_THE_WAY = 1;
export const HALF_BACK = 2;
export const strikePicture = (part) => (part < 0.2 ? DRAWN_BACK : part < 0.65 ? ALL_THE_WAY : HALF_BACK);
