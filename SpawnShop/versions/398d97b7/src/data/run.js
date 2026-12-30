// Times in seconds, distances in game pixels.

// The path on to the next stage. You only have to walk into it.
export const WAY = { reach: 20, hold: 0.15 };

// What comes at you when you first walk into a room: the time between two of them.
export const PACK = { apart: 0.12 };

// How much of the map you fill in, in squares, before it heals you.
export const PIECE = 600;

// Hopping down from raised ground, and climbing up it with a rope.
export const HOP = {
  push: 0.12, // against the edge for this long first
  speed: 150, // so 0.2 seconds over the side and 0.3 down the front
  height: 12, // at the top of the hop
  safeAfter: 0.1, // nothing can hurt you for this long after it
  climb: 75, // the speed up, so half a second for the front. You can be hurt on the way
};

export const LADDER = {
  reach: 12,
  hold: 0.7, // stand on it this long to go down. Dodging across takes 0.3 at most
  close: 110, // how near you have to be for a hidden one to go on the minimap, if it isn't on your screen yet
  arriveSafe: 2, // nothing can hurt you for this long on a new floor
};

export const LEVER = {
  reach: 18, // walk this close to pull it
  keyReach: 32, // or to a gate that you have the key for
};

export const CHEST = {
  reach: 18,
};

// A trip that starts on the floor you want to try (#try-desert). Nothing of it is kept.
export const TRIAL = {
  oxygen: 240,
  changes: [{ stat: 'maxHp', add: 400 }, { stat: 'damage', times: 4 }],
};
