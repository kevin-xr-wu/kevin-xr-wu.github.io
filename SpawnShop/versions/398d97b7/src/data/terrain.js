// What some kinds of ground do to you. Distances in game pixels, times in seconds. All of these
// are first guesses.

// How fast you wade through it, next to your own speed. The monsters that live there are used to it.
export const MUD = { pace: 0.6 };

// You're quick on it, but slow to start, to stop and to turn. `grip` is how much of the way to
// where you steer your speed gets in a second.
export const ICE = { pace: 1.2, grip: 2.4 };

// Each one goes off again and again, in its own time. It glows first.
export const VENT = {
  every: [6, 10],
  warn: 1.1,
  area: 31, // as large as the fire that shows it, and so are the others that burst
  damage: 9, // to you and whoever is with you. The floor's strength multiplies both
  burn: 24, // to monsters
  near: 420, // the ones further away from you than this don't matter
};

// What some gear makes of a few of the monsters you beat.
export const VOLATILE = { area: 31, wait: 0.25, share: 0.6 }; // `share` of its full HP, to the monsters around it
