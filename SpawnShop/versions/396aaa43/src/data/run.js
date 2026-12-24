// Times in seconds, distances in game pixels.

export const RUN = {
  warning: 30, // the clock turns red with this much left
};

export const LADDER = {
  reach: 12,
  hold: 0.7, // stand on it this long to go down. Dodging across takes 0.3 at most
  arriveSafe: 2, // nothing can hurt you for this long on a new floor
  hints: [0.2, 0.11], // how wide the circle around it is, as a share of the floor
};

export const CHEST = {
  reach: 18,
  xp: 16,
  gems: 4, // that the XP is split over
};
