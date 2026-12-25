// Distances in game pixels, speeds in game pixels a second. A floor's `strength`
// in floors.js multiplies hp, damage and xp.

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

  // Every other floor's three are the same as the forest's in the same order, until
  // each gets something of its own to do in phase 6.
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

export const WIDEST = Math.max(...Object.values(MONSTERS).map((kind) => kind.radius)) * ELITE.size;
