// Distances in game pixels, speeds in game pixels a second. A floor's `strength`
// in floors.js multiplies hp, damage and xp. The bosses are in bosses.js.

import { BOSSES } from './bosses.js';

// What one kind on each floor does besides walking up to you. sim/habits.js has the rules.
// All of these are first guesses.
export const HABITS = {
  // Stays back and spits where you are at that moment, so a step aside is enough.
  cobra: {
    way: 'spit',
    range: 120, // short enough that you can see it, on a phone too
    keep: 90, // it comes no closer than this
    near: 36, // unless you come this close. Then it bites
    windUp: 0.7,
    every: 3,
    between: 0.5, // seconds between two of them, however many there are
    shot: { speed: 115, area: 4, life: 1.9 },
  },
  // Aims, holds that line for a moment, then runs along it.
  goat: {
    way: 'charge',
    range: 120,
    from: 36, // closer than this it just butts you
    aim: 0.45, // it still turns with you
    hold: 0.35, // it doesn't any more, so this is when to step aside
    speed: 250,
    past: 50, // how far it runs on behind you
    damage: 1.5, // times its own
    daze: 0.9, // it stands still after it
    every: 3,
    between: 0.6,
  },
  // Waits where your light ends until there are enough of them, then they all run in.
  spider: {
    way: 'stalk',
    ring: 1, // how far out it waits, as a part of your light
    lit: 0.85, // if your light comes over it, it doesn't wait
    lost: 1.5, // left this far behind, it can wait again
    pack: 4,
    patience: 3, // one that waited this long goes alone
    hurry: 1.6, // times its speed
    rush: 2.5, // seconds
  },
  // Goes straight through walls and gates, but not up or down a cliff.
  wraith: {
    way: 'haunt',
    slow: 0.6, // inside a wall, times its speed. It can't hurt you from in there
    near: 24, // this close to you it goes round like the others
  },
  // Crouches, then jumps to where you are at that moment. You see where it will come down.
  toad: {
    way: 'leap',
    range: 130,
    from: 44, // closer than this it just bites
    crouch: 0.5,
    air: 0.65, // seconds. Nothing touches it up there but your knives
    area: 18, // around where it lands
    damage: 1.5, // times its own
    every: 3,
    between: 0.45,
  },
  // Stands as still as any scarecrow while you face its way, and runs when you don't.
  scarecrow: {
    way: 'creep',
    range: 240,
    aside: 10, // it has to be this far to that side of you, or you're not really looking
    hurry: 1.55, // times its speed. You're still a little faster
  },
  // Bursts a moment after you beat it. That hurts the monsters around it too.
  imp: {
    way: 'burst',
    area: 31,
    wait: 0.75,
    damage: 1.5, // times its own
    burn: 1.1, // times the HP it had, to the others
  },
  // It's so cold around it that you slow down.
  draugr: {
    way: 'chill',
    area: 62,
    slow: 0.6, // times your speed
    linger: 0.25, // seconds that it lasts once you're out of it
  },
};

export const MONSTERS = {
  goblin: {
    radius: 7,
    speed: 50,
    speedSpread: 0.15, // each one is up to 15% slower or faster, so crowds string out
    hp: 20,
    damage: 8,
    xp: 2,
    weight: 1, // how much of a knockback it shrugs off
  },
  // The fastest, but one knife is enough.
  wolf: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  // Slow, and takes a lot.
  myconid: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  // Every other floor's three have the forest's numbers in the same order. One on each floor
  // also has something of its own to do, from HABITS below.
  cobra: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  scorpion: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  mummy: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  goat: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  bat: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  golem: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  kobold: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  spider: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  beetle: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  guard: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  wraith: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  gargoyle: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  toad: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  dragonfly: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  troll: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  scarecrow: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  crow: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  snail: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  imp: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  salamander: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  crab: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },

  draugr: { radius: 7, speed: 50, speedSpread: 0.15, hp: 20, damage: 8, xp: 2, weight: 1 },
  hare: { radius: 6, speed: 72, speedSpread: 0.08, hp: 10, damage: 6, xp: 2, weight: 0.8 },
  walrus: { radius: 10, speed: 34, speedSpread: 0.1, hp: 80, damage: 14, xp: 8, weight: 3 },
};

// What an elite of any kind is, next to an ordinary one.
export const ELITE = {
  size: 1.5, // the pictures are made this much bigger too, in src/render/enlarge.js
  speed: 0.95,
  hp: 12,
  damage: 1.5,
  xp: 15,
  weight: 4,
  gems: 6, // that its XP is split over
};

export const WIDEST = Math.max(...Object.values(MONSTERS).map(({ radius }) => radius * ELITE.size), ...Object.values(BOSSES).map(({ radius }) => radius));
