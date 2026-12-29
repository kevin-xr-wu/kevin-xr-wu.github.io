// Times in seconds, distances in game pixels.

export const RUN = {
  warning: 20, // the clock turns red with this much left, and the node for it starts working
};

// Seconds that go on the clock when you walk on to the next stage, and when you beat a boss.
export const MORE_TIME = { stage: 20, boss: 45 };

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
  rich: 3, // times the XP and gold of an ordinary one. It also heals you all the way
  reach: 18,
  xp: 16,
  gems: 4, // that the XP is split over
  trap: { knives: 16, every: 0.35 }, // in each round, and the time between two
};

// A run that starts on the floor you want to try (#try-desert). Nothing in it is kept.
export const TRIAL = {
  start: 60, // how far into a run it is, so every kind of monster is there
  limit: 240,
  upgrades: [{ stat: 'maxHp', add: 400 }, { stat: 'damage', times: 4 }],
};
